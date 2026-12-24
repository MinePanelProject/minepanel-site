/* Framework-independent interaction module.
 * Loaded from app.html with `defer`. It only manipulates already-rendered
 * DOM state; it never fetches content or contains endpoint URLs.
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
		const openLabel = nav.dataset.openLabel || 'Open navigation';
		const closeLabel = nav.dataset.closeLabel || 'Close navigation';

		function setOpen(open, returnFocus) {
			nav.dataset.state = open ? 'open' : 'closed';
			toggle.setAttribute('aria-expanded', String(open));
			toggle.setAttribute('aria-label', open ? closeLabel : openLabel);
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

	/* ─── Locale preference ─── */
	(function () {
		const supported = (document.documentElement.dataset.locales || '').split(',').filter(Boolean);
		Object.assign(window, {
			minepanelSetLocale(locale) {
				if (!supported.includes(locale)) return false;
				try {
					window.localStorage.setItem('minepanel_locale', locale);
				} catch {
					/* storage may be blocked; cookie below is the SSR source */
				}
				document.cookie = `minepanel_locale=${encodeURIComponent(locale)}; Path=/; Max-Age=31536000; SameSite=Lax`;
				const segments = window.location.pathname.split('/').filter(Boolean);
				const current = supported.includes(segments[0]) ? segments[0] : 'en';
				const rest = current === 'en' ? segments : segments.slice(1);
				const base = rest.length ? `/${rest.join('/')}` : '';
				const target = locale === 'en' ? base || '/' : `/${locale}${base}`;
				window.location.assign(`${target}${window.location.search}${window.location.hash}`);
				return true;
			}
		});

		document.querySelectorAll('.language-switch').forEach((details) => {
			details.addEventListener('toggle', () => {
				if (!details.open) return;
				document.querySelectorAll('.language-switch[open]').forEach((other) => {
					if (other !== details) other.removeAttribute('open');
				});
			});
		});

		document.querySelectorAll('.language-option').forEach((option) => {
			option.addEventListener('click', () => {
				const locale = option.getAttribute('data-locale');
				if (locale && typeof window.minepanelSetLocale === 'function') {
					window.minepanelSetLocale(locale);
				}
			});
		});

		document.addEventListener('click', (event) => {
			document.querySelectorAll('.language-switch[open]').forEach((details) => {
				if (!details.contains(event.target)) details.removeAttribute('open');
			});
		});

		document.addEventListener('keydown', (event) => {
			if (event.key !== 'Escape') return;
			document.querySelectorAll('.language-switch[open]').forEach((details) => {
				details.removeAttribute('open');
				details.querySelector('summary')?.focus();
			});
		});
	})();

	/* ─── Back to top ─── */
	(function () {
		const button = document.querySelector('.back-to-top');
		if (!button) return;
		let frame = 0;
		function update() {
			frame = 0;
			button.hidden = window.scrollY < 600;
		}
		function schedule() {
			if (!frame) frame = window.requestAnimationFrame(update);
		}
		window.addEventListener('scroll', schedule, { passive: true });
		update();
		button.addEventListener('click', () => {
			const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
			window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
		});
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
