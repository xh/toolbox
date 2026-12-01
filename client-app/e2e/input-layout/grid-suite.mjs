/* global window, document, innerHeight, innerWidth */
/**
 * Grid inline-editing suite for the input-layout runner, on /app/forms/inputLabGridEdit. Every
 * step uses real mouse and keyboard input. Per theme and sizing mode it records:
 *
 * - layout: every editor open in full-row mode, and each editor alone in single-cell mode (so
 *   focused), against its cell and the cell text in the row below
 * - popovers: the Select editor's menu and the Date editor's calendar, opened and driven by keys
 * - popups: the TextArea and the 600px Select popup editors
 *
 * Standard mode, per theme, adds the behavior pass: how an edit starts and ends per editor, Tab
 * order in full-row mode, Enter moving down, the invalid, read-only and disabled cells, and
 * quickToggle. Results go to g-<theme>-*.json as {meta, inputs}; invariants.mjs checks them.
 */

const MODES = ['tiny', 'compact', 'standard', 'large'];
const EDITORS = ['name', 'amount', 'category', 'date', 'active'];
const NARROW = ['amountNarrow', 'dateNarrow'];

export async function gridEditSuite({page, save, wait, goto, setTheme, task}) {
    const ilge = (fn, ...args) => page.evaluate(([f, a]) => window.ilGE[f](...a), [fn, args]);
    const configure = async cfg => {
        await ilge('configure', cfg);
        await wait(600);
    };
    const cellXY = (row, col) =>
        page.evaluate(
            ([r, c]) => {
                const e = document.querySelector(
                    `.ag-row[row-index="${r}"] .ag-cell[col-id="${c}"]`
                );
                e.scrollIntoView({block: 'nearest', inline: 'nearest'});
                const b = e.getBoundingClientRect();
                return [b.left + b.width / 2, b.top + b.height / 2];
            },
            [row, col]
        );
    const state = () =>
        page.evaluate(() => {
            const ae = document.activeElement;
            const editingCell = document.querySelector('.ag-cell-inline-editing');
            return {
                editing: !!editingCell || !!document.querySelector('.ag-popup-editor'),
                editingCol: editingCell?.getAttribute('col-id') ?? null,
                focusCol: ae?.closest('.ag-cell')?.getAttribute('col-id') ?? null,
                focusRow: ae?.closest('.ag-row')?.getAttribute('row-index') ?? null,
                focusTag: ae
                    ? `${ae.tagName.toLowerCase()}.${String(ae.className).split(' ')[0]}`
                    : null
            };
        });
    const cellText = (row, col) =>
        page.evaluate(
            ([r, c]) =>
                document
                    .querySelector(`.ag-row[row-index="${r}"] .ag-cell[col-id="${c}"]`)
                    ?.textContent.trim(),
            [row, col]
        );
    const measureOpen = () => task(page, 'grid-measure');

    for (const theme of ['light', 'dark']) {
        await goto(page, '/app/forms/inputLab');
        await setTheme(page, theme);
        await goto(page, '/app/forms/inputLabGridEdit');
        await page.waitForFunction(() => window.ilGE);
        const layout = {},
            pops = {};
        for (const mode of MODES) {
            // Full-row: every editor open in row 0.
            await configure({mode, fullRow: true, clicksToEdit: 2});
            await ilge('beginEdit', 0);
            await wait(500);
            Object.assign(layout, prefix(`${mode}.fullRow`, await measureOpen()));
            await ilge('endEdit');
            // Single-cell: each editor alone, so it is the focused one.
            await configure({mode, fullRow: false, clicksToEdit: 2});
            for (const col of [...EDITORS, ...NARROW]) {
                await page.mouse.dblclick(...(await cellXY(0, col)));
                await wait(400);
                Object.assign(layout, prefix(`${mode}.single`, await measureOpen()));
                await page.keyboard.press('Escape');
                await wait(250);
            }
            // Select menu: open with ArrowDown, move, filter, pick.
            await page.mouse.dblclick(...(await cellXY(0, 'category')));
            await wait(400);
            await page.keyboard.press('ArrowDown');
            await wait(300);
            const menu = await menuState();
            await page.keyboard.press('ArrowDown');
            await wait(150);
            const afterArrow = (await menuState()).active;
            await page.keyboard.type('Cha');
            await wait(300);
            const filtered = await menuState();
            await page.keyboard.press('Enter');
            await wait(400);
            pops[`${mode}.selectMenu`] = {
                ...menu,
                arrowMovesActive: afterArrow !== menu.active ? afterArrow : false,
                filterOptions: filtered.options,
                enterPicked: await ilge('value', 0, 'category'),
                enterEndedEdit: !(await state()).editing
            };
            await configure({mode, fullRow: false, clicksToEdit: 2});
            // Date calendar: open with ArrowDown, try arrow keys, Escape once.
            await page.mouse.dblclick(...(await cellXY(0, 'date')));
            await wait(400);
            await page.keyboard.press('ArrowDown');
            await wait(400);
            const cal = await calendarState();
            await page.keyboard.press('ArrowRight');
            await wait(200);
            const calArrow = await calendarState();
            await page.keyboard.press('Escape');
            await wait(300);
            const afterEsc = await state();
            pops[`${mode}.dateCalendar`] = {
                ...cal,
                arrowKeyFocus: calArrow.focus,
                arrowMovedDay: calArrow.focusedDay !== cal.focusedDay ? calArrow.focusedDay : false,
                escapeClosesCalendarOnly: !calArrow.open ? null : afterEsc.editing
            };
            if ((await state()).editing) await page.keyboard.press('Escape');
            // Popup editors.
            for (const col of ['notes', 'selectWide']) {
                await page.mouse.dblclick(...(await cellXY(0, col)));
                await wait(500);
                pops[`${mode}.popup.${col}`] = await popupState(col);
                await page.keyboard.press('Escape');
                await wait(300);
            }
        }
        save(`g-${theme}-layout.json`, {layout: {meta: meta('layout'), inputs: layout}});
        save(`g-${theme}-popovers.json`, {popovers: {meta: meta('popovers'), inputs: pops}});

        // Behavior pass, standard mode.
        const beh = {};
        const fresh = cfg => configure({mode: 'standard', fullRow: false, clicksToEdit: 2, ...cfg});
        for (const col of [...EDITORS, 'notes']) {
            await fresh();
            const orig = await cellText(0, col),
                origValue = await ilge('value', 0, col);
            const rec = {};
            await page.mouse.dblclick(...(await cellXY(0, col)));
            await wait(400);
            rec.dblclick = (await state()).editing;
            await page.keyboard.press('Escape');
            await wait(250);
            await page.mouse.click(...(await cellXY(0, col)));
            await page.keyboard.press('Enter');
            await wait(400);
            rec.enter = (await state()).editing;
            await page.keyboard.press('Escape');
            await wait(250);
            await page.keyboard.press('F2');
            await wait(400);
            rec.f2 = (await state()).editing;
            await page.keyboard.press('Escape');
            await wait(250);
            // Type to start: a printable key starts the edit with that key.
            await page.keyboard.type('7');
            await wait(400);
            const t = await state();
            rec.typeToStart = t.editing;
            await page.keyboard.type('8');
            await page.keyboard.press('Escape');
            await wait(300);
            // The record value and the rendered cell text, which can disagree.
            rec.escapeRestoresValue = String(await ilge('value', 0, col)) === String(origValue);
            const textNow = await cellText(0, col);
            rec.escapeRestoresText = textNow === orig || textNow;
            // Commit on blur: edit, change, click another row.
            await fresh();
            await page.mouse.dblclick(...(await cellXY(0, col)));
            await wait(400);
            if (col === 'name' || col === 'amount' || col === 'notes' || col === 'date') {
                await page.keyboard.press('ControlOrMeta+a');
                await page.keyboard.type({amount: '42', date: '2026-02-20'}[col] ?? 'Blur');
            } else if (col === 'category') {
                // Typing filters the menu; a blur does not pick the active option.
                await page.keyboard.type('Del');
            } else if (col === 'active') {
                await page.keyboard.press('Space');
            }
            await wait(200);
            await page.mouse.click(...(await cellXY(3, 'locked')));
            await wait(500);
            const after = await state();
            rec.blurEnds = !after.editing;
            rec.blurCommitted = (await cellText(0, col)) !== orig ? await cellText(0, col) : false;
            // Single click starts an edit when clicksToEdit is 1.
            await fresh({clicksToEdit: 1});
            await page.mouse.click(...(await cellXY(0, col)));
            await wait(400);
            rec.singleClick = (await state()).editing;
            await page.keyboard.press('Escape');
            beh[`edit.${col}`] = rec;
        }
        // Enter moves down after an edit.
        await fresh({enterDown: true});
        await page.mouse.dblclick(...(await cellXY(0, 'name')));
        await wait(400);
        await page.keyboard.press('Enter');
        await wait(400);
        beh['enterDown'] = await state();
        // Full-row Tab and Shift+Tab order.
        await fresh({fullRow: true});
        await page.mouse.dblclick(...(await cellXY(0, 'name')));
        await wait(500);
        const tabs = [],
            backs = [];
        for (let i = 0; i < 9; i++) {
            await page.keyboard.press('Tab');
            await wait(150);
            const s = await state();
            tabs.push(s.editing ? s.focusCol : `(${s.focusCol ?? 'none'}, not editing)`);
        }
        for (let i = 0; i < 9; i++) {
            await page.keyboard.press('Shift+Tab');
            await wait(150);
            const s = await state();
            backs.push(s.editing ? s.focusCol : `(${s.focusCol ?? 'none'}, not editing)`);
        }
        beh['fullRow.tab'] = {tab: tabs.join(' > '), shiftTab: backs.join(' > ')};
        await page.keyboard.press('Escape');
        // States: invalid cell (row 1 amount), read-only column, disabled cell (row 2 name).
        await fresh();
        await wait(500);
        const flagOf = () =>
            page.evaluate(
                () =>
                    document
                        .querySelector('.ag-row[row-index="1"] .ag-cell[col-id="amount"]')
                        .className.match(/xh-cell--flag-\w+/)?.[0] ?? false
            );
        const flagAfterValidate = await flagOf();
        await page.mouse.dblclick(...(await cellXY(1, 'amount')));
        await wait(400);
        const editorEdge = (await measureOpen()).inputs?.['amount'] ?? null;
        // Commit another invalid value, which re-renders the cell.
        await page.keyboard.press('ControlOrMeta+a');
        await page.keyboard.type('-6');
        await page.keyboard.press('Enter');
        await wait(500);
        beh['state.invalid'] = {
            flagAfterValidate,
            flagAfterEdit: await flagOf(),
            editorEdge: editorEdge && {box: editorEdge.box, focused: editorEdge.focused}
        };
        for (const [key, row, col] of [
            ['state.readonlyColumn', 0, 'locked'],
            ['state.disabledCell', 2, 'name']
        ]) {
            const r = {};
            await page.mouse.dblclick(...(await cellXY(row, col)));
            await wait(400);
            r.dblclick = (await state()).editing;
            await page.keyboard.press('Escape');
            await page.mouse.click(...(await cellXY(row, col)));
            await page.keyboard.press('F2');
            await wait(300);
            r.f2 = (await state()).editing;
            await page.keyboard.press('Escape');
            await page.keyboard.press('Enter');
            await wait(300);
            r.enter = (await state()).editing;
            await page.keyboard.press('Escape');
            beh[key] = r;
        }
        // quickToggle, with clicksToEdit 1 and 2.
        for (const clicks of [1, 2]) {
            await fresh({clicksToEdit: clicks});
            const before = await ilge('value', 0, 'toggle');
            await page.mouse.click(...(await cellXY(0, 'toggle')));
            await wait(400);
            const one = await ilge('value', 0, 'toggle');
            await page.mouse.dblclick(...(await cellXY(0, 'toggle')));
            await wait(400);
            beh[`quickToggle.clicks${clicks}`] = {
                singleClickToggled: one !== before,
                afterDblclick: await ilge('value', 0, 'toggle'),
                startedValue: before
            };
        }
        save(`g-${theme}-behavior.json`, {behavior: {meta: meta('behavior'), inputs: beh}});
    }
    await setTheme(page, 'light');

    function meta(variant) {
        return {page: '/app/forms/inputLabGridEdit', variant};
    }
    function prefix(p, res) {
        return Object.fromEntries(
            Object.entries(res.inputs ?? {}).map(([k, v]) => [`${p}.${k}`, v])
        );
    }
    async function menuState() {
        return page.evaluate(() => {
            const r2 = v => Math.round(v * 100) / 100;
            const menu = document.querySelector('.xh-select__menu');
            const cell = document.querySelector('.ag-cell-inline-editing');
            if (!menu || !cell) return {open: false};
            const M = menu.getBoundingClientRect(),
                C = cell.getBoundingClientRect();
            const opts = [...menu.querySelectorAll('.xh-select__option')];
            return {
                open: true,
                cellW: r2(C.width),
                menuW: r2(M.width),
                dx: r2(M.left - C.left),
                gapBelow: r2(M.top - C.bottom),
                inViewport:
                    M.top >= 0 && M.left >= 0 && M.bottom <= innerHeight && M.right <= innerWidth,
                optionH: opts[0] ? r2(opts[0].getBoundingClientRect().height) : null,
                options: opts.map(o => o.textContent).join('|'),
                active: opts.find(o => /--is-focused/.test(o.className))?.textContent ?? null
            };
        });
    }
    async function calendarState() {
        return page.evaluate(() => {
            const r2 = v => Math.round(v * 100) / 100;
            const pop = [...document.querySelectorAll('.xh-popover__floating')].find(p =>
                p.querySelector('.rdp-root, .xh-date-input__popover')
            );
            const cell = document.querySelector('.ag-cell-inline-editing');
            const ae = document.activeElement;
            if (!pop || !cell)
                return {
                    open: false,
                    focus: `${ae?.tagName.toLowerCase()}.${String(ae?.className).split(' ')[0]}`
                };
            const P = pop.getBoundingClientRect(),
                C = cell.getBoundingClientRect();
            return {
                open: true,
                cellW: r2(C.width),
                popW: r2(P.width),
                popH: r2(P.height),
                dx: r2(P.left - C.left),
                dy: r2(P.top - C.top),
                placement:
                    (pop
                        .querySelector('[class*="content-wrapper--"]')
                        ?.className.match(/content-wrapper--(top|bottom|left|right)/) || [])[1] ??
                    null,
                inViewport:
                    P.top >= 0 && P.left >= 0 && P.bottom <= innerHeight && P.right <= innerWidth,
                focus: `${ae?.tagName.toLowerCase()}.${String(ae?.className).split(' ')[0]}`,
                focusedDay:
                    pop.querySelector('.rdp-focused, [class*="focused"] button, button:focus')
                        ?.textContent ?? null
            };
        });
    }
    async function popupState(col) {
        return page.evaluate(c => {
            const r2 = v => Math.round(v * 100) / 100;
            const pop = document.querySelector('.ag-popup-editor');
            const cell = document.querySelector(`.ag-row[row-index="0"] .ag-cell[col-id="${c}"]`);
            if (!pop) return {open: false};
            const P = pop.getBoundingClientRect(),
                C = cell.getBoundingClientRect(),
                box = pop.querySelector('textarea, .xh-select__control'),
                B = box?.getBoundingClientRect();
            return {
                open: true,
                cellW: r2(C.width),
                popW: r2(P.width),
                popH: r2(P.height),
                dx: r2(P.left - C.left),
                dy: r2(P.top - C.top),
                boxW: B && r2(B.width),
                boxH: B && r2(B.height),
                inViewport:
                    P.top >= 0 && P.left >= 0 && P.bottom <= innerHeight && P.right <= innerWidth,
                focusInEditor: pop.contains(document.activeElement)
            };
        }, col);
    }
}
