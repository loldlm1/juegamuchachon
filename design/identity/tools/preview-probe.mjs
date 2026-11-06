// Injected by the finite tool only. Calls the real callback, never draws or schedules rAF.
export function installPreviewProbe() {
  const nativeRaf = window.requestAnimationFrame.bind(window);
  const probe = window.previewProbe = { active:false, cpu:[], intervals:[], decoded:[], preparation:[], callbacks:0 };
  let previous, buildStart;
  const decode = HTMLImageElement.prototype.decode;
  HTMLImageElement.prototype.decode = async function (...args) {
    const start = performance.now();
    try { return await decode.apply(this,args); }
    finally { probe.decoded.push({url:this.src, decodeMs:performance.now()-start, pixels:this.naturalWidth*this.naturalHeight}); }
  };
  const replace = SVGSVGElement.prototype.replaceChildren;
  SVGSVGElement.prototype.replaceChildren = function (...args) {
    if (this.closest('#catalog-preview')) buildStart = performance.now();
    return replace.apply(this,args);
  };
  const toggle = SVGSVGElement.prototype.toggleAttribute;
  SVGSVGElement.prototype.toggleAttribute = function (name,force) {
    const value = toggle.call(this,name,force);
    if (name === 'hidden' && force === false && buildStart !== undefined) {
      probe.preparation.push({svgBuildAndFirstDrawMs:performance.now()-buildStart, readySinceNavigationMs:performance.now(), nodes:this.querySelectorAll('*').length});
      buildStart = undefined;
    }
    return value;
  };
  window.requestAnimationFrame = callback => nativeRaf(timestamp => {
    const collect = probe.active && document.querySelector('#catalog-preview')?.dataset.mode === 'running';
    const start = performance.now();
    try { callback(timestamp); }
    finally {
      probe.callbacks++;
      if (collect) {
        probe.cpu.push(performance.now()-start);
        probe.intervals.push(previous === undefined ? null : timestamp-previous);
        previous = timestamp;
      } else previous = undefined;
    }
  });
}
