// Deprecated WebVR path — kept as a no-op so startup is not blocked.
function initViveInterface(globals) {
    return {
        render: function() {
            if (globals.threeView && globals.threeView.renderer) {
                globals.threeView.renderer.render(
                    globals.threeView.scene,
                    globals.threeView.camera
                );
            }
        }
    };
}
