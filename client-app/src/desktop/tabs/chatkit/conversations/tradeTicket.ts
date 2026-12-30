import type {
    ChatUiAction,
    ChatUiAdapter,
    ChatUiDocument,
    ChatUiState,
    ChatUiStateAction
} from '@xh/hoist-chat-kit/genui';
import {HoistBase} from '@xh/hoist/core';
import {fmtNumber, fmtPercent} from '@xh/hoist/format';
import {bindable} from '@xh/hoist/mobx';
import {isFinite} from 'lodash';

/**
 * A trade ticket with state, for the Document State demo. The server sends the facts of a position
 * in a `trade-ticket` data part. The adapter gives its document a `ChatUiStateSpec`: the side and
 * the quantity live in a `TicketState`, the inputs write them through bindings, and the figures
 * and buttons resolve again on each change.
 *
 * A document written as JSON - a `show_ui` call, an `xh.chat.ui` data part - holds no functions,
 * so it cannot have state. State comes from code: a text format or an adapter, such as this one.
 */
export interface TradeTicketPayload {
    symbol: string;
    sector: string;
    price: number;
    /** Shares held. */
    position: number;
    /** The book's net asset value, and the market value of the sector. */
    nav: number;
    sectorValue: number;
    /** Largest share of the book any one sector may hold. */
    limit: number;
    /** Shares the ticket starts at. */
    suggested: number;
}

export const TRADE_TICKET_ADAPTER: ChatUiAdapter = {
    dataType: 'trade-ticket',
    translate: (payload: TradeTicketPayload): ChatUiDocument => ({
        // Stands for the ticket where nothing renders it, such as in copied text.
        root: 'summary',
        elements: {
            summary: {component: 'markdown', props: {text: `A trade ticket for ${payload.symbol}.`}}
        },
        state: {
            create: () => new TicketState(payload),
            resolve: (state: TicketState) => resolveTicket(state)
        }
    })
};

//------------------
// Implementation
//------------------
type Side = 'Sell' | 'Buy';

/**
 * The ticket's state. The catalog creates it once, when the ticket first renders, and destroys it
 * with its message. Its steps live here, never in an action, so a model cannot write them.
 */
class TicketState extends HoistBase implements ChatUiState {
    readonly payload: TradeTicketPayload;

    @bindable accessor side: Side = 'Sell';
    @bindable accessor quantity: number;

    constructor(payload: TradeTicketPayload) {
        super();
        this.payload = payload;
        this.quantity = payload.suggested;
    }

    /** Shares to sell to bring the sector back to its limit. */
    get toLimit(): number {
        const {sectorValue, nav, limit, price, position} = this.payload;
        return Math.min(position, Math.ceil((sectorValue - limit * nav) / price));
    }

    async runActionAsync(stateAction: ChatUiStateAction) {
        switch (stateAction.id) {
            case 'toLimit':
                this.quantity = this.toLimit;
                break;
            case 'reset':
                this.side = 'Sell';
                this.quantity = this.payload.suggested;
                break;
        }
    }
}

/**
 * The ticket for the state as it stands. It runs in a MobX observer on each render, so it must
 * only read the state. The user writes a value, which the catalog accepts unchecked, so treat each
 * one as untrusted.
 */
function resolveTicket(state: TicketState): ChatUiDocument {
    const {symbol, sector, price, position, nav, sectorValue, limit, suggested} = state.payload,
        side: Side = state.side === 'Buy' ? 'Buy' : 'Sell',
        qty = isFinite(state.quantity) ? state.quantity : 0,
        maxQty = side === 'Sell' ? position : 100000,
        isValid = qty >= 1 && qty <= maxQty && Number.isInteger(qty),
        signed = side === 'Sell' ? -qty : qty,
        weightAfter = (sectorValue + signed * price) / nav;

    return {
        root: 'ticket',
        elements: {
            ticket: {
                component: 'stack',
                props: {title: `${symbol} - trade ticket`},
                children: ['inputs', 'figures', 'buttons']
            },
            inputs: {component: 'stack', props: {direction: 'row'}, children: ['side', 'qty']},
            side: {
                component: 'segmentedControl',
                props: {name: 'side', label: 'Side', options: ['Sell', 'Buy'], value: side},
                bindings: {value: {set: value => (state.side = value as Side)}}
            },
            qty: {
                component: 'numberInput',
                props: {
                    name: 'quantity',
                    label: 'Shares',
                    value: state.quantity,
                    rules: {required: true, min: 1, max: maxQty}
                },
                bindings: {value: {set: value => (state.quantity = value as number)}}
            },
            figures: {
                component: 'propertyTable',
                props: {
                    entries: [
                        {
                            label: 'Notional',
                            value: qty * price,
                            format: {name: 'number', prefix: '$', precision: 0}
                        },
                        {
                            label: 'Shares after',
                            value: position + signed,
                            format: {name: 'number', precision: 0}
                        },
                        {
                            label: `${sector} after`,
                            value: weightAfter,
                            format: {name: 'percent', precision: 1},
                            intent: weightAfter > limit ? 'danger' : 'success'
                        }
                    ]
                }
            },
            buttons: {
                component: 'stack',
                props: {direction: 'row', gap: 'small'},
                children: ['toLimit', 'reset', 'submit']
            },
            toLimit: {
                component: 'button',
                props: {
                    label: 'Trim to the limit',
                    action: {
                        type: 'state',
                        id: 'toLimit',
                        summary: `Sets the ticket to ${fmtShares(state.toLimit)} shares, which brings ${sector} to ${fmtPct(limit)}.`,
                        // The state reads the side, and refuses the step when it cannot apply.
                        ...(side === 'Buy'
                            ? {disabledReason: 'A buy adds to the sector. Switch to Sell.'}
                            : {})
                    }
                }
            },
            reset: {
                component: 'button',
                props: {
                    label: 'Reset',
                    action: {
                        type: 'state',
                        id: 'reset',
                        summary: `Puts the ticket back to sell ${fmtShares(suggested)} shares.`
                    }
                }
            },
            submit: {
                component: 'button',
                props: {
                    label: 'Send ticket',
                    intent: 'primary',
                    action: submitAction(isValid, {symbol, side, quantity: qty}, maxQty)
                }
            }
        }
    };
}

// A valid ticket sends itself as a message, with its values in the context. An invalid one gets a
// state action with a reason, so the button shows why it cannot send.
function submitAction(
    isValid: boolean,
    ticket: {symbol: string; side: Side; quantity: number},
    maxQty: number
): ChatUiAction {
    return isValid
        ? {type: 'send', text: `Send the ${ticket.symbol} ticket.`, context: ticket}
        : {
              type: 'state',
              id: 'submit',
              summary: 'Sends the ticket.',
              disabledReason: `Enter a whole number of shares, from 1 to ${fmtShares(maxQty)}.`
          };
}

function fmtShares(value: number): string {
    return fmtNumber(value, {precision: 0, asHtml: false}) as string;
}

function fmtPct(value: number): string {
    return fmtPercent(value, {precision: 0, asHtml: false}) as string;
}
