// Simulator: click a parameter name to see what it means.
// Labels are marked in the page as class="var" data-var="key".
(function () {
    var G = {
        "strainClip": ["Max strain %", "Strain color limit",
            "The strain shown as full red in the strain color map. Blue is 0% strain; anything at or above this value is red. Lower it to bring out small differences. Default 5%. Display only: it does not change the simulation."],
        "axialStiffness": ["Axial stiffness (EA)", "Resistance to stretching",
            "How strongly every edge resists changing length (Young's modulus times cross-sectional area; each edge's stiffness is EA divided by its original length). Higher values keep the paper from stretching but force smaller time steps, so folding settles more slowly. Default 20."],
        "faceStiffness": ["Face stiffness (k<sub>face</sub>)", "Resistance to shearing",
            "How strongly each triangle's interior angles are held near their flat-pattern values. Keeps thin triangles from collapsing and makes the simulation more stable. Default 0.2."],
        "creaseStiffness": ["Fold stiffness (k<sub>fold</sub>)", "Drive on mountain and valley creases",
            "How strongly mountain and valley creases are pulled toward their target fold angle, per unit crease length. Higher values fold more forcefully. Default 0.7."],
        "panelStiffness": ["Facet crease stiffness (k<sub>facet</sub>)", "Flatness of facet creases",
            "How strongly facet creases (the edges added to split faces into triangles) are held flat, per unit length. Higher values keep faces flatter. Default 0.7."],
        "damping": ["Damping ratio (&zeta;)", "Energy loss",
            "How quickly motion dies out. Low values let the model oscillate and wobble; higher values settle it faster. Most patterns are stable between 0.01 and 0.5. Default 0.45."],
        "foldSpeed": ["Fold speed", "Speed of Play",
            "How fast Play folds and unfolds the pattern. At 1, folding from flat to fully folded takes about 10 seconds; at 2, about 5 seconds. Slower folding gives the model more time to settle at each angle."],
        "foldPercent": ["Fold %", "How far the pattern is folded",
            "The percentage of each crease's target fold angle currently applied: 0% is the flat crease pattern, 100% is fully folded. Drag the slider or press Play."],
        "angle": ["Dihedral angle (°)", "Fold angle at each sample",
            "The fold angle when the row was recorded, from 0° (flat) to 180° (fully folded). Collect records one row per degree."],
        "strain": ["Engineering strain (%)", "Average strain across the mesh",
            "The average engineering strain of the mesh at that angle: how much the edges have stretched or shortened, as a percentage of their original lengths. Near 0 means the pattern folds cleanly; higher values mean the crease pattern is forcing the paper to deform."]
    };

    var pop = document.createElement("div");
    pop.className = "var-pop";
    pop.setAttribute("role", "dialog");
    pop.hidden = true;
    document.body.appendChild(pop);
    var current = null;

    function hide() { pop.hidden = true; if (current) current.classList.remove("var-active"); current = null; }

    function show(el) {
        var d = G[el.getAttribute("data-var")];
        if (!d) return;
        if (current) current.classList.remove("var-active");
        current = el; el.classList.add("var-active");
        pop.innerHTML = '<div class="var-pop__sym">' + d[0] + '</div><div class="var-pop__name">' + d[1] + '</div><div class="var-pop__def">' + d[2] + '</div>';
        pop.hidden = false;
        var r = el.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
        var vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
        var left = Math.min(Math.max(8, r.left), vw - w - 8);
        var top = r.bottom + 6;
        if (top + h > vh - 8) top = Math.max(8, r.top - h - 6);   // flip above near the bottom
        pop.style.left = left + "px";
        pop.style.top = top + "px";
    }

    document.addEventListener("click", function (e) {
        var el = e.target.closest ? e.target.closest(".var") : null;
        if (el) { if (el === current) hide(); else show(el); return; }
        if (!pop.contains(e.target)) hide();
    });
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") hide();
        var el = document.activeElement;
        if ((e.key === "Enter" || e.key === " ") && el && el.classList && el.classList.contains("var")) { e.preventDefault(); show(el); }
    });
    window.addEventListener("resize", hide);
})();
