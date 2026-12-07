(function () {
  'use strict';
  function boot() {
    try {
      if (/[?&]static=1/.test(location.search)) document.body.classList.add('static');
      window.HK_UI.init();
      if (/[?&]autotest=1/.test(location.search)) {
        window.__errs = [];
        window.addEventListener('error', function (e) { window.__errs.push(e.message); });
        setTimeout(function () {
          var UI = window.HK_UI, E = window.HK_ENGINE, out = [];
          function step(name, fn) {
            try { fn(); out.push('OK   ' + name); }
            catch (e) { out.push('FAIL ' + name + ' :: ' + e.message); }
          }
          for (var w = 0; w < 12; w++) {
            (UI.state.cases || []).forEach(function (c) { E.resolveCase(UI.state, c.uid, 0); });
            E.advance(UI.state, 'normal');
            var ev = E.getEvent(UI.state);
            if (ev) E.applyEvent(UI.state, 0);
          }
          step('renderHUD', function () { UI.renderHUD(); });
          step('openDept', function () { UI.openDept('cardio'); UI.closeSheet(); });
          step('openBuilding', function () { UI.openBuilding('research'); UI.closeSheet(); });
          step('switchReport', function () { UI.switchView('report'); });
          step('switchStaff', function () { UI.switchView('staff'); });
          step('switchDept', function () { UI.switchView('dept'); });
          step('openSave', function () { UI.openSave(); UI.closeSheet(); });
          step('openAchievements', function () { UI.openAchievements(); UI.closeSheet(); });
          step('openMenu', function () { UI.openMenu(); UI.closeSheet(); });
          step('openResearch', function () { UI.openResearch(); UI.closeSheet(); });
          step('openAlliance', function () { UI.openAlliance(); UI.closeSheet(); });
          step('openCenters', function () { UI.openCenters(); UI.closeSheet(); });
          step('openSpecialty', function () { UI.openSpecialty('cardio'); UI.closeSheet(); });
          step('openGuide', function () { UI.openGuide(); UI.closeSheet(); });
          step('openCases', function () { UI.openCases(); UI.closeSheet(); });
          step('encodeDecode', function () {
            var code = E.encode(UI.state);
            var s2 = E.decode(code);
            if (s2.week !== UI.state.week) throw new Error('roundtrip week mismatch');
          });
          step('scrollKeep', function () {
            UI.openCases();
            var el = document.getElementById('sheet');
            el.scrollTop = 260;
            var before = el.scrollTop;
            UI.chooseCase(UI.state.cases[0].uid, 0);
            var after = el.scrollTop;
            if (Math.abs(after - before) > 6) throw new Error('scroll reset ' + before + ' -> ' + after);
            UI.closeSheet();
          });
          step('showWeekReport', function () { UI.showWeekReport(UI.state.weekReport || { week: 1, profit: 0, margin: 0, op: 0, out: 0, surg: 0, rev: 0, cost: 0, four: 0, ddd: 0, cmi: 0, patSat: 0, staffSat: 0, msgs: [] }); UI.closeModal(); });
          UI.switchView('yard');
          var d = document.createElement('div');
          d.style.cssText = 'position:fixed;z-index:9999;inset:0;background:#fff;padding:18px;font:12px monospace;white-space:pre-wrap;color:#111;overflow:auto';
          d.textContent = 'AUTOTEST week=' + UI.state.week + ' money=' + Math.round(UI.state.money) + ' grade=' + UI.state.grade + '\n' + out.join('\n') + '\nJS errors: ' + (window.__errs.join('; ') || 'none');
          document.body.appendChild(d);
        }, 900);
      }
      if (/[?&]diag=1/.test(location.search)) {
        setTimeout(function () {
          var a = document.getElementById('app'), n = document.getElementById('nav'), c = document.getElementById('scene');
          var iso = window.HK_ISO || {};
          var d = document.createElement('div');
          d.style.cssText = 'position:fixed;z-index:9999;left:0;top:0;right:0;background:#fff;color:#000;font:12px monospace;padding:6px;line-height:1.6';
          d.textContent = 'win=' + innerWidth + 'x' + innerHeight +
            ' app=' + a.clientWidth + 'x' + a.clientHeight +
            ' nav=' + n.clientWidth + ' canvas=' + c.clientWidth + 'x' + c.clientHeight +
            ' iso=' + (iso.scale || 0).toFixed(3) + ',' + (iso.ox || 0).toFixed(0) + ',' + (iso.oy || 0).toFixed(0);
          document.body.appendChild(d);
        }, 900);
      }
    } catch (e) {
      console.error(e);
      var app = document.getElementById('app');
      if (app) {
        app.innerHTML = '<div style="padding:40px;font-size:13px;line-height:1.8;color:#1B2A41">' +
          '<b>启动失败</b><br>' + (e && e.message ? e.message : e) + '</div>';
        app.classList.add('on');
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
