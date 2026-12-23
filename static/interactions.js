/* Framework-independent interaction module.
 * Loaded from app.html with `defer`. It only manipulates already-rendered
 * DOM state — it never fetches content or contains endpoint URLs.
 */
(function () {
	'use strict';

	/* ─── Navigation ─── */
	(function () {
		const nav = document.querySelector('nav.site-nav');
		if (!nav) return;
		const toggle = nav.querySelector('.nav-toggle');
		const scrim = nav.querySelector('.nav-scrim');
		const items = Array.from(nav.querySelectorAll('.nav-item'));
		if (!toggle || !scrim) return;

		const narrow = window.matchMedia('(max-width: 960px)');
		const inertTargets = [document.getElementById('main-content'), document.querySelector('.site-footer')].filter(Boolean);

		function setOpen(open, returnFocus) {
			nav.dataset.state = open ? 'open' : 'closed';
			toggle.setAttribute('aria-expanded', String(open));
			toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
			const inert = open && narrow.matches;
			inertTargets.forEach((target) => {
				target.inert = inert;
			});
			if (returnFocus) toggle.focus();
		}

		const sections = items
			.map((item) => item.dataset.section)
			.filter((section) => section && section !== 'github')
			.map((section) => document.getElementById(section))
			.filter(Boolean);

		let frame = 0;
		function updateCurrent() {
			frame = 0;
			const threshold = nav.getBoundingClientRect().bottom + 24;
			const atBottom =
				window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
			let current = sections.length ? sections[0].id : 'about';
			if (atBottom && sections.length) {
				current = sections[sections.length - 1].id;
			} else {
				for (const section of sections) {
					if (section.getBoundingClientRect().top <= threshold) current = section.id;
				}
			}
			nav.dataset.current = current;
			items.forEach((item) => {
				if (item.dataset.section === current) item.setAttribute('aria-current', 'location');
				else item.removeAttribute('aria-current');
			});
		}

		function scheduleUpdate() {
			if (!frame) frame = window.requestAnimationFrame(updateCurrent);
		}

		updateCurrent();
		window.addEventListener('scroll', scheduleUpdate, { passive: true });
		window.addEventListener('resize', scheduleUpdate);
		window.addEventListener('hashchange', scheduleUpdate);

		toggle.addEventListener('click', () => setOpen(nav.dataset.state !== 'open', false));
		scrim.addEventListener('click', () => setOpen(false, true));
		nav.addEventListener('keydown', (event) => {
			if (event.key === 'Escape' && nav.dataset.state === 'open') {
				event.preventDefault();
				setOpen(false, true);
			}
		});
		items.forEach((item) => item.addEventListener('click', () => setOpen(false, false)));
		narrow.addEventListener('change', () => setOpen(false, false));
		setOpen(false, false);
	})();

	/* ─── Roadmap tabs ─── */
	(function () {
		const tabs = Array.from(document.querySelectorAll('.roadmap-tab'));
		if (!tabs.length) return;
		const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));

		function selectTab(tab) {
			tabs.forEach((t, i) => {
				const active = t === tab;
				t.setAttribute('aria-selected', String(active));
				t.tabIndex = active ? 0 : -1;
				if (panels[i]) panels[i].hidden = !active;
			});
		}

		tabs.forEach((tab, i) => {
			tab.addEventListener('click', () => selectTab(tab));
			tab.addEventListener('keydown', (e) => {
				let next = null;
				if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
				else if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
				else if (e.key === 'Home') next = tabs[0];
				else if (e.key === 'End') next = tabs[tabs.length - 1];
				if (next) {
					e.preventDefault();
					selectTab(next);
					next.focus();
				}
			});
		});
	})();
})();
