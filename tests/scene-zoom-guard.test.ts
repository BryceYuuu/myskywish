import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENE_SELECTOR, sceneZoomGuardScript } from '../src/lib/scene-zoom-guard';

class FakeElement { constructor(private readonly inside: boolean) {} closest(selector: string) { return selector === SCENE_SELECTOR && this.inside ? this : null; } }

test('a pinch over the globe or a scene never zooms the page; scrolling and pinches elsewhere are left alone', () => {
  const listeners: Record<string, (event: Event) => void> = {};
  const scope = { addEventListener: (name: string, listener: (event: Event) => void, options: AddEventListenerOptions) => {
    assert.equal(options.passive, false, `${name} must be able to cancel the page zoom`); listeners[name] = listener;
  } };
  // Run the exact inline script text with nothing but these globals, as the browser does before React.
  const code = sceneZoomGuardScript.replace(/^<script>|<\/script>$/g, '');
  new Function(...Object.keys(scope), code)(...Object.values(scope));
  const fire = (name: string, init: { ctrlKey?: boolean; inside: boolean }) => {
    const event = { type: name, ctrlKey: !!init.ctrlKey, target: new FakeElement(init.inside), defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
    listeners[name](event as unknown as Event); return event.defaultPrevented;
  };
  assert.equal(fire('wheel', { ctrlKey: true, inside: true }), true, 'trackpad pinch over the globe');
  assert.equal(fire('wheel', { ctrlKey: false, inside: true }), false, 'plain scrolling still reaches the map and the page');
  assert.equal(fire('wheel', { ctrlKey: true, inside: false }), false, 'pinch elsewhere on the site keeps zooming the page');
  for (const name of ['gesturestart', 'gesturechange', 'gestureend']) {
    assert.equal(fire(name, { inside: true }), true, `Safari ${name} over a scene`);
    assert.equal(fire(name, { inside: false }), false, `Safari ${name} elsewhere`);
  }
});
