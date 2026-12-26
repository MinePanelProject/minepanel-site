import type { Locale } from './locales';
import en from './messages/en.json' with { type: 'json' };
import zh from './messages/zh.json' with { type: 'json' };
import hi from './messages/hi.json' with { type: 'json' };
import es from './messages/es.json' with { type: 'json' };
import ar from './messages/ar.json' with { type: 'json' };
import bn from './messages/bn.json' with { type: 'json' };
import pt from './messages/pt.json' with { type: 'json' };
import ru from './messages/ru.json' with { type: 'json' };
import ja from './messages/ja.json' with { type: 'json' };
import de from './messages/de.json' with { type: 'json' };
import fr from './messages/fr.json' with { type: 'json' };
import id from './messages/id.json' with { type: 'json' };
import tr from './messages/tr.json' with { type: 'json' };
import ko from './messages/ko.json' with { type: 'json' };
import vi from './messages/vi.json' with { type: 'json' };
import it from './messages/it.json' with { type: 'json' };
import pl from './messages/pl.json' with { type: 'json' };
import fa from './messages/fa.json' with { type: 'json' };
import ur from './messages/ur.json' with { type: 'json' };
import nl from './messages/nl.json' with { type: 'json' };

export type Messages = typeof en;

const MESSAGES: Record<Locale, Messages> = {
	en,
	zh,
	hi,
	es,
	ar,
	bn,
	pt,
	ru,
	ja,
	de,
	fr,
	id,
	tr,
	ko,
	vi,
	it,
	pl,
	fa,
	ur,
	nl
};

export function getMessages(locale: Locale): Messages {
	return MESSAGES[locale] ?? MESSAGES.en;
}
