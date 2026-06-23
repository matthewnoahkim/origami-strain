// Inject GPU shader sources into the DOM for dynamicSolver (getElementById).
(function () {
    if (typeof GPU_SHADERS === 'undefined') {
        console.error('GPU_SHADERS is not defined');
        return;
    }
    var head = document.head;
    Object.keys(GPU_SHADERS).forEach(function (id) {
        if (document.getElementById(id)) return;
        var el = document.createElement('script');
        el.id = id;
        el.type = id === 'vertexShader' ? 'x-shader/x-vertex' : 'x-shader/x-fragment';
        el.text = GPU_SHADERS[id];
        head.appendChild(el);
    });
})();
