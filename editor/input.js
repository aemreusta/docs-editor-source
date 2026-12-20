// Scoped to the desktop Word SDK in the pinned build. Never store document
// text outside this frame or retain a failed insertion after its lock ends.
function createParagraphInput(frame) {
    const page = frame.document;
    let enter = null;
    let pending = null;
    let input = null;

    function cancel() {
        enter = null;
        input = null;
        if (pending) {
            frame.clearTimeout(pending.timer);
            pending.points = [];
            pending.editor = pending.doc = pending.paragraph = null;
            pending = null;
        }
    }

    function isArea(node) {
        return node && node.id === "area_id" && node === page.activeElement;
    }

    page.addEventListener("keydown", event => {
        if (event.key === "Shift") return;
        if (event.isComposing || event.ctrlKey || event.altKey || event.metaKey ||
            event.key.length !== 1 || !isArea(event.target)) cancel();
        if (event.isTrusted && event.key === "Enter" && !event.isComposing &&
            !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey && isArea(event.target)) {
            enter = event.target;
        }
    }, true);
    page.addEventListener("keyup", event => {
        if (event.key === "Enter") enter = null;
    }, true);
    for (const kind of ["focusout", "pointerdown", "compositionstart", "paste", "cut"]) {
        page.addEventListener(kind, cancel, true);
    }
    frame.addEventListener("blur", cancel);
    frame.addEventListener("pagehide", cancel);
    page.addEventListener("input", event => {
        input = null;
        if (!pending) return;
        if (!event.isTrusted || event.isComposing || event.inputType !== "insertText" ||
            event.target !== pending.area) return cancel();
        input = event;
    }, true);
    page.addEventListener("input", () => { input = null; });

    function wrap(callback) {
        if (!isArea(enter) || pending) return callback;
        const request = { area: enter, points: [] };
        pending = request;
        enter = null;
        request.timer = frame.setTimeout(cancel, 2000);
        return function (reply) {
            const { editor, doc, paragraph, area, points } = request;
            if (pending === request) cancel();
            const result = callback.apply(this, arguments);
            if (points.length && reply && reply.lock && !reply.error) {
                if (isArea(area) && page.hasFocus() && editor.ye() === doc &&
                    doc.Qh() === paragraph && !editor.M7()) {
                    // Use the normal SDK insertion, including permissions, undo and sync.
                    doc.KY(points);
                }
            }
            return result;
        };
    }

    function insert(editor, doc, points) {
        const result = doc.KY(points);
        if (!pending || !input) return result;
        if (result !== false || !Array.isArray(points) || !isArea(pending.area) ||
            points.length + pending.points.length > 256 ||
            input.data !== String.fromCodePoint(...points)) {
            cancel();
            return result;
        }
        input = null;
        const paragraph = doc.Qh();
        if (!paragraph || (pending.doc && (pending.doc !== doc || pending.paragraph !== paragraph))) {
            cancel();
            return result;
        }
        Object.assign(pending, { editor, doc, paragraph });
        pending.points.push(...points);
        return result;
    }
    return { wrap, insert };
}
