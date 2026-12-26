/**
 * Over the globe and the city scenes a pinch zooms the scene, never the page. A trackpad pinch arrives
 * as ctrl+wheel (Safari also sends gesture events); before the map has loaded nothing claimed it, so the
 * browser zoomed the whole page, and once the map was ready it took the same gesture for the globe, leaving
 * the page stuck zoomed in. This runs as an inline script at the start of <body>, before React, so it holds
 * from the first frame. Elsewhere on the site pinch and keyboard page zoom keep working as usual.
 * Written as plain script text (not a function's source) so no compiler helper can leak into it.
 */
export const SCENE_SELECTOR = '.home-scene,.city3d-page,.journey-renderer';

export const sceneZoomGuardScript = `<script>(function(){
var inScene=function(e){var t=e.target;return !!(t&&t.closest&&t.closest(${JSON.stringify(SCENE_SELECTOR)}));};
addEventListener('wheel',function(e){if(e.ctrlKey&&inScene(e))e.preventDefault();},{passive:false});
['gesturestart','gesturechange','gestureend'].forEach(function(n){addEventListener(n,function(e){if(inScene(e))e.preventDefault();},{passive:false});});
})()</script>`;
