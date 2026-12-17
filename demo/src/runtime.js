/* Tiny renderer for the PRORSA demo: template holes, sc-if, sc-for, events, setState. */
(function () {
  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (patch) {
    var p = typeof patch === 'function' ? patch(this.state, this.props) : patch;
    var prev = this.state; this.state = Object.assign({}, this.state, p);
    if (this.__render) this.__render(prev);
  };
  DCLogic.prototype.forceUpdate = function () { if (this.__render) this.__render(this.state); };
  window.DCLogic = DCLogic;

  var WHOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/, ANY = /\{\{\s*([^}]+?)\s*\}\}/g;
  function look(path, scope) {
    if (path === 'true') return true; if (path === 'false') return false;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    var parts = path.split('.'), v;
    for (var i = scope.length - 1; i >= 0; i--) { if (scope[i] && parts[0] in scope[i]) { v = scope[i][parts[0]]; break; } }
    for (var j = 1; j < parts.length && v != null; j++) v = v[parts[j]];
    return v;
  }
  function interp(str, scope) { return str.replace(ANY, function (_, p) { var v = look(p, scope); return v == null ? '' : String(v); }); }
  var EVT = { onClick: 'click', onChange: 'input', onInput: 'input', onSubmit: 'submit', onKeyDown: 'keydown', onFocus: 'focus', onBlur: 'blur' };

  function build(node, scope, out, svg) {
    if (node.nodeType === 3) { out.push(document.createTextNode(interp(node.nodeValue, scope))); return; }
    if (node.nodeType !== 1) return;
    var tag = node.tagName.toLowerCase();
    if (tag === 'template' && node.hasAttribute('data-sc')) {
      var kind = node.getAttribute('data-sc'), kids = node.content.childNodes;
      if (kind === 'if') {
        var m = WHOLE.exec(node.getAttribute('value') || ''); var c = m ? look(m[1], scope) : false;
        if (c) for (var i = 0; i < kids.length; i++) build(kids[i], scope, out, svg);
      } else {
        var lm = WHOLE.exec(node.getAttribute('list') || ''); var list = (lm ? look(lm[1], scope) : []) || [];
        var as = node.getAttribute('as') || 'item';
        list.forEach(function (item, idx) { var sc = {}; sc[as] = item; sc.$index = idx; var s2 = scope.concat([sc]); for (var k = 0; k < kids.length; k++) build(kids[k], s2, out, svg); });
      }
      return;
    }
    var inSvg = svg || tag === 'svg';
    var el = inSvg ? document.createElementNS('http://www.w3.org/2000/svg', node.tagName) : document.createElement(tag); el.__h = {};
    for (var a = 0; a < node.attributes.length; a++) {
      var at = node.attributes[a], name = at.name, val = at.value;
      if (name.indexOf('hint-') === 0) continue;
      var wm = WHOLE.exec(val);
      var ev = null; for (var key in EVT) if (key.toLowerCase() === name) ev = EVT[key];
      if (ev) { if (wm) el.__h[ev] = look(wm[1], scope); continue; }
      var v = wm ? look(wm[1], scope) : interp(val, scope);
      if (name === 'value' && (tag === 'input' || tag === 'textarea')) { el.__val = v == null ? '' : String(v); continue; }
      if (v === false || v == null) continue;
      el.setAttribute(name, v === true ? '' : String(v));
    }
    var ch = []; for (var n = 0; n < node.childNodes.length; n++) build(node.childNodes[n], scope, ch, inSvg);
    ch.forEach(function (c) { el.appendChild(c); });
    out.push(el);
  }

  function attach(el) {
    ['click', 'input', 'submit', 'keydown', 'focus', 'blur'].forEach(function (e) {
      el.addEventListener(e, function (evt) { var h = el.__h && el.__h[e]; if (typeof h === 'function') h(evt); });
    });
  }
  function fresh(n) { // attach listeners across a new subtree
    if (n.nodeType !== 1) return n;
    if (n.__h && Object.keys(n.__h).length) attach(n), n.__live = true;
    if (n.__val !== undefined) n.value = n.__val;
    for (var i = 0; i < n.childNodes.length; i++) fresh(n.childNodes[i]);
    return n;
  }
  function morph(old, nu) {
    if (old.nodeType !== nu.nodeType || (old.nodeType === 1 && (old.tagName !== nu.tagName || old.getAttribute('data-k') !== nu.getAttribute('data-k')))) { old.parentNode.replaceChild(fresh(nu), old); return; }
    if (old.nodeType === 3) { if (old.nodeValue !== nu.nodeValue) old.nodeValue = nu.nodeValue; return; }
    var i, oa = old.attributes, na = nu.attributes;
    for (i = oa.length - 1; i >= 0; i--) if (!nu.hasAttribute(oa[i].name)) old.removeAttribute(oa[i].name);
    for (i = 0; i < na.length; i++) if (old.getAttribute(na[i].name) !== na[i].value) old.setAttribute(na[i].name, na[i].value);
    old.__h = nu.__h; if (!old.__live && Object.keys(nu.__h || {}).length) { attach(old); old.__live = true; }
    if (nu.__val !== undefined && old.value !== nu.__val) old.value = nu.__val;
    var oc = Array.prototype.slice.call(old.childNodes), nc = Array.prototype.slice.call(nu.childNodes);
    for (i = 0; i < nc.length; i++) { if (i < oc.length) morph(oc[i], nc[i]); else old.appendChild(fresh(nc[i])); }
    for (i = nc.length; i < oc.length; i++) old.removeChild(oc[i]);
  }

  window.mountDC = function (src, Component, mountEl, props) {
    src = src.replace(/<helmet>([\s\S]*?)<\/helmet>/, function (_, h) { var t = document.createElement('div'); t.innerHTML = h; Array.prototype.slice.call(t.childNodes).forEach(function (c) { document.head.appendChild(c); }); return ''; });
    src = src.replace(/<sc-(if|for)\b/g, '<template data-sc="$1"').replace(/<\/sc-(if|for)>/g, '</template>');
    var tpl = document.createElement('template'); tpl.innerHTML = src;
    var inst = new Component(props || {}); inst.props = props || {};
    var root = document.createElement('div'); mountEl.appendChild(root);
    var first = true;
    inst.__render = function (prev) {
      var out = []; var vals = inst.renderVals();
      for (var i = 0; i < tpl.content.childNodes.length; i++) build(tpl.content.childNodes[i], [vals], out);
      var nu = document.createElement('div'); out.forEach(function (c) { nu.appendChild(c); });
      if (first) { first = false; fresh(nu); mountEl.replaceChild(nu, root); root = nu; if (inst.componentDidMount) inst.componentDidMount(); }
      else { morph(root, nu); if (inst.componentDidUpdate) inst.componentDidUpdate(inst.props, prev || {}); }
      inst.__vals = vals;
    };
    inst.__render();
    return inst;
  };
})();
