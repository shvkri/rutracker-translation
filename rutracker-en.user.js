// ==UserScript==
// @name         RuTracker Hybrid EN
// @namespace    https://github.com/shvkri/rutracker_translation
// @version      2.2.0
// @description  Instant English translation for RuTracker UI, categories, posts, and dynamic spoilers using a curated dictionary + cached real-time fallback.
// @author       shvkri (forked from L-at-nnes)
// @homepageURL  https://github.com/shvkri/rutracker_translation
// @match        *://rutracker.org/forum/*
// @match        *://rutracker.net/forum/*
// @match        *://rutracker.nl/forum/*
// @grant        GM_xmlhttpRequest
// @connect      translate.googleapis.com
// @downloadURL  https://raw.githubusercontent.com/shvkri/rutracker_translation/main/rutracker-en.user.js
// @updateURL    https://raw.githubusercontent.com/shvkri/rutracker_translation/main/rutracker-en.user.js
// @run-at       document-start
// ==/UserScript==

(function () {
  "use strict";

  const CONFIG = {
    translatePosts: true,      // Torrent descriptions, forum replies, spoilers
    translateTitles: true,     // Russian parts of torrent/topic titles (pure English untouched)
    translateUsernames: false, // Keep Russian usernames as-is
    cacheKey: "rt_hybrid_en_cache_v1",
    maxCacheEntries: 8000,
    maxCacheStringLen: 400,
    highBatchMaxChars: 1400,
    highBatchMaxItems: 20,
    lowBatchMaxChars: 3500,
    lowBatchMaxItems: 50,
    highConcurrent: 5,
    lowConcurrent: 2,
    flushDelayMs: 15,
  };

  // Inline SVGs (avoids Windows missing country-flag emoji glyphs)
  const UK_FLAG_SVG =
    '<svg width="20" height="13" viewBox="0 0 60 30" style="display:block;border-radius:2px">' +
    '<rect width="60" height="30" fill="#012169"/>' +
    '<path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6"/>' +
    '<path d="M0,0 L60,30 M60,0 L0,30" stroke="#C8102E" stroke-width="2.5"/>' +
    '<path d="M30,0 V30 M0,15 H60" stroke="#fff" stroke-width="10"/>' +
    '<path d="M30,0 V30 M0,15 H60" stroke="#C8102E" stroke-width="6"/>' +
    "</svg>";

  const RU_FLAG_SVG =
    '<svg width="20" height="13" viewBox="0 0 60 30" style="display:block;border-radius:2px">' +
    '<rect width="60" height="10" y="0" fill="#fff"/>' +
    '<rect width="60" height="10" y="10" fill="#0039A6"/>' +
    '<rect width="60" height="10" y="20" fill="#D52B1E"/>' +
    "</svg>";

  const TRASH_ICON_SVG =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block">' +
    '<path d="M3 6h18"/><path d="M8 6V4h8v2"/>' +
    '<path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>' +
    "</svg>";

  // =========================================================================
  // CURATED UI + TORRENT TEMPLATE DICTIONARY (0 ms offline translation)
  // =========================================================================
  const UI_DICT = {
    "Главная": "Home",
    "Трекер": "Tracker",
    "Поиск": "Search",
    "Группы": "Groups",
    "Правила": "Rules",
    "Донаты": "Donations",
    "Профиль": "Profile",
    "Выход": "Log out",
    "Вход": "Log in",
    "ЛС ✉": "PM ✉",
    "Мои сообщения": "My messages",
    "Мои раздачи": "My torrents",
    "Избранное": "Bookmarks",
    "Будущие закачки": "Future downloads",
    "Настройки": "Settings",
    "Настройки / Изменить профиль": "Settings / Edit profile",
    "Карта форумов": "Forum map",
    "Категории": "Categories",
    "Форум": "Forum",
    "Новости": "News",
    "Новости трекера": "Tracker news",
    "ОБХОД БЛОКИРОВОК": "Blocking circumvention",
    "Обход блокировок": "Blocking circumvention",

    "Поиск по раздачам": "Search torrents",
    "Перейти к разделу": "Go to category",
    "Все имеющиеся": "All available",
    "фильтр по названию раздела": "Filter by category name",
    "Упорядочить по": "Sort by",
    "Зарегистрирован": "Date added",
    "Название темы": "Topic title",
    "Количество скачиваний": "Downloads",
    "Количество сидов": "Seeds",
    "Количество личей": "Leechers",
    "Размер": "Size",
    "по возрастанию": "Ascending",
    "по убыванию": "Descending",
    "Торренты за": "Torrents from",
    "за все время": "All time",
    "за сегодня": "Today",
    "последние 3 дня": "Last 3 days",
    "посл. неделю": "Last week",
    "посл. 2 недели": "Last 2 weeks",
    "последний месяц": "Last month",
    "Автор раздачи": "Release author",
    "Показывать только": "Show only",
    "Только открытые раздачи": "Only open torrents",
    "Новые с посл. посещения": "New since last visit",
    "Новые с последнего посещения": "New since last visit",
    "Скрыть содержимое {...}": "Hide spoiler content {...}",
    "Название содержит": "Title contains",
    "В подразделах": "In subforums",
    "По форуму": "By forum",
    "В Google": "In Google",
    "в google": "In Google",
    "в duck": "In Duck",
    "Ссылки": "Links",
    "Простой поиск": "Simple search",
    "Ссылка на выбранные разделы": "Link to selected sections",
    "Помощь по поиску": "Search help",
    "Как пользоваться Поиском": "How to use search",
    "раздачи": "Torrents",
    "раздач": "torrents",
    "все темы": "All topics",
    "по info_hash": "By info_hash",
    "Поиск на rutracker.org": "Search on RuTracker.org",
    "Поиск только по трекеру": "Search tracker only",

    "Тема": "Topic",
    "Темы": "Topics",
    "Автор": "Author",
    "Добавлен": "Added",
    "Добавлено": "Added",
    "Ответы": "Replies",
    "Отв.": "Replies",
    "Ответов": "Replies",
    "Сообщения": "Posts",
    "Сообщений": "Posts",
    "Сообщ.": "Posts",
    "Посл. сообщение": "Last post",
    "Торрент": "Torrent",
    "Раздача": "Torrent",
    "Сиды": "Seeds",
    "Личи": "Leechers",
    "Пиров": "Peers",
    "Живых": "Active",
    "проверено": "Verified",
    "не проверено": "Unverified",
    "не оформлено": "Not formatted",
    "недооформлено": "Incomplete",
    "сомнительно": "Doubtful",
    "повтор": "Duplicate",
    "поглощена": "Absorbed",
    "некондиция": "Substandard",
    "премодерация": "Pre-moderation",
    "закрыто": "Closed",
    "закрыто правообладателем": "Closed by rightsholder",
    "временная": "Temporary",
    "обычная": "Regular",
    "золотая": "Gold",
    "серебряная": "Silver",
    "Для некондиционных раздач": "Substandard torrents",
    "Для некондиционных раздач (HD Video)": "Substandard torrents (HD Video)",
    "Для некондиционных раздач (UHD Video)": "Substandard torrents (UHD Video)",

    "Скачать .torrent": "Download .torrent",
    "Скачать по magnet-ссылке": "Download via magnet link",
    "Список файлов": "File list",
    "Добавить в «Будущие закачки»": "Add to Future downloads",
    "Сказать \"Спасибо\"": "Say Thanks",
    "Последние поблагодарившие": "Latest thanks",
    "Статистика раздачи": "Torrent statistics",
    "Статус": "Status",
    "Тип": "Type",
    "Сравнить с др. раздачей": "Compare with another torrent",
    "Покраснели раздачи?": "Torrents turned red?",
    "Как тут качать": "How to download here",
    "Как качать": "How to download",
    "Развернуть": "Expand",
    "Свернуть": "Collapse",
    "показать": "Show",
    "Скрыть категории": "Hide categories",
    "Вверх": "Top",
    "Вниз": "Bottom",
    "Пред.": "Prev",
    "След.": "Next",
    "Страница": "Page",
    "Страницы": "Pages",
    "Ответить": "Reply",
    "Отправить": "Send",
    "[Цитировать]": "[Quote]",
    "[Профиль]": "[Profile]",
    "[ЛС]": "[PM]",
    "[Код]": "[Code]",
    "Сегодня": "Today",
    "Вчера": "Yesterday",
    "Нет": "None",
    "Да": "Yes",
    "Удалить": "Delete",
    "Опции показа": "Display options",
    "Показывать": "Show",
    "Не показывать": "Do not show",
    "Вернуться на главную": "Back to home",
    "Версия для печати": "Printable version",
    "Хранители": "Keepers",
    "Хранитель": "Keeper",
    "Антиквары": "Antiquarians",
    "Антиквар": "Antiquarian",
    "Модераторы": "Moderators",
    "Модератор": "Moderator",
    "Администратор": "Administrator",
    "Пользователь": "User",
    "Гость": "Guest",
    "Стаж": "Member for",
    "Откуда": "From",
    "Отдано": "Uploaded",
    "Сидируемые раздачи": "Seeding torrents",
    "Входящие": "Inbox",
    "Исходящие": "Outbox",
    "Отправленные": "Sent",
    "Сохранённые": "Saved",
    "Новогодний раздел": "New Year section",
    "НОВОГОДНИЙ РАЗДЕЛ": "New Year section",

    // Common torrent-post template fields
    "Год выпуска": "Release year",
    "Дата выхода": "Release date",
    "Жанр": "Genre",
    "Разработчик": "Developer",
    "Издатель": "Publisher",
    "Издательство": "Publisher",
    "Платформа": "Platform",
    "Версия": "Version",
    "Версия игры": "Game version",
    "Тип издания": "Release type",
    "Язык интерфейса": "Interface language",
    "Язык озвучки": "Voice language",
    "Язык субтитров": "Subtitle language",
    "Субтитры": "Subtitles",
    "Таблэтка": "Crack",
    "Таблетка": "Crack",
    "Лекарство": "Crack",
    "Системные требования": "System requirements",
    "Минимальные системные требования": "Minimum system requirements",
    "Рекомендуемые системные требования": "Recommended system requirements",
    "Минимальные": "Minimum",
    "Рекомендуемые": "Recommended",
    "Операционная система": "Operating system",
    "Процессор": "Processor",
    "Оперативная память": "RAM",
    "Видеокарта": "Graphics card",
    "Звуковая карта": "Sound card",
    "Свободное место на жестком диске": "Free disk space",
    "Свободное место на диске": "Free disk space",
    "Место на диске": "Disk space",
    "Описание": "Description",
    "Особенности релиза": "Release features",
    "Особенности репака": "Repack features",
    "Особенности игры": "Game features",
    "Установка": "Installation",
    "Порядок установки": "Installation instructions",
    "Установка и запуск": "Installation & launch",
    "Скриншоты": "Screenshots",
    "Скрытый текст": "Hidden text",
    "Список изменений": "Changelog",
    "Доп. информация": "Additional info",
    "Дополнительная информация": "Additional info",
    "Примечание": "Note",
    "Регион": "Region",
    "Прошивка": "Firmware",
    "Код диска": "Disc ID",
    "Работоспособность проверена": "Tested working",
    "Мультиплеер": "Multiplayer",
    "Режиссер": "Director",
    "Режиссёр": "Director",
    "В ролях": "Cast",
    "Страна": "Country",
    "Продолжительность": "Duration",
    "Перевод": "Translation",
    "Качество": "Quality",
    "Формат": "Format",
    "Видео": "Video",
    "Аудио": "Audio",
    "Исполнитель": "Artist",
    "Альбом": "Album",
    "Стиль": "Style",
    "Битрейт": "Bitrate",
    "Треклист": "Tracklist",
    "Серия": "Series",
    "Количество страниц": "Pages",
    "Не требуется": "Not required",
    "Присутствует": "Included",
    "Вшита": "Built-in",
    "Отсутствует": "None",
    "Лицензия": "Official release",
    "Пиратка": "Unofficial",
    "Английский": "English",
    "Русский": "Russian",
    "Многоязычный": "Multilingual",
  };

  const UI_DICT_LOWER = Object.create(null);
  for (const [k, v] of Object.entries(UI_DICT)) {
    UI_DICT_LOWER[k.toLowerCase()] = v;
  }

  const PREFIX_DICT = {
    "Результатов поиска:": "Search results:",
    "Страницы:": "Pages:",
    "Скачан:": "Downloaded:",
    ".torrent скачан:": ".torrent downloaded:",
    "Зарегистрирован:": "Registered:",
    "Выделено из:": "Split from:",
    "Максимальный вес:": "Maximum size:",
    "Срок хранения ЛС -": "PM retention period -",
  };

  const MONTH_DICT = {
    "Янв": "Jan", "Фев": "Feb", "Мар": "Mar", "Апр": "Apr",
    "Май": "May", "Июн": "Jun", "Июл": "Jul", "Авг": "Aug",
    "Сен": "Sep", "Окт": "Oct", "Ноя": "Nov", "Дек": "Dec",
  };

  const UNIT_BASE = {
    "секунда": "second", "секунды": "second", "секунд": "second",
    "минута": "minute", "минуты": "minute", "минут": "minute", "мин": "minute",
    "час": "hour", "часа": "hour", "часов": "hour",
    "день": "day", "дня": "day", "дней": "day", "дн": "day",
    "месяц": "month", "месяца": "month", "месяцев": "month",
    "год": "year", "года": "year", "лет": "year",
  };

  const CYRILLIC_RE = /[а-яёА-ЯЁ]/;
  const DATE_RE = new RegExp(
    "^(\\d{1,2}-)(" + Object.keys(MONTH_DICT).join("|") + ")((?:-\\d{2,4})?(?:\\s+\\d{1,2}:\\d{2})?(?:\\s+by)?)$"
  );
  const INLINE_DATE_RE = new RegExp(
    "(\\d{1,2}-)(" + Object.keys(MONTH_DICT).join("|") + ")(?=-\\d{2,4})", "g"
  );
  const UNIT_RE = new RegExp(
    "(\\d+)\\s+(" + Object.keys(UNIT_BASE).join("|") + ")\\.?(?![а-яёА-ЯЁa-zA-Z])", "g"
  );
  const TIMES_RE = /(\d+)\s+раз(?:а)?(?![а-яёА-ЯЁa-zA-Z])/g;
  const AGO_RE = /(\s)назад(?![а-яёА-ЯЁa-zA-Z])/;

  // =========================================================================
  // PERSISTENT CACHE (localStorage)
  // =========================================================================
  let persistCache = Object.create(null);
  try {
    const raw = localStorage.getItem(CONFIG.cacheKey);
    if (raw) persistCache = Object.assign(Object.create(null), JSON.parse(raw));
  } catch { /* ignore */ }

  const memCache = new Map();
  let saveTimer = null;

  function normalizeKey(str) {
    return str.replace(/\[НГ\]/g, "[New Year]").replace(/\s+/g, " ").trim();
  }

  function cacheGet(normKey) {
    if (memCache.has(normKey)) return memCache.get(normKey);
    if (Object.prototype.hasOwnProperty.call(persistCache, normKey)) return persistCache[normKey];
    return null;
  }

  function cacheSet(normKey, val) {
    if (!val) return;
    memCache.set(normKey, val);
    if (normKey.length <= CONFIG.maxCacheStringLen) {
      persistCache[normKey] = val;
      if (!saveTimer) {
        saveTimer = setTimeout(() => {
          saveTimer = null;
          try {
            const keys = Object.keys(persistCache);
            if (keys.length > CONFIG.maxCacheEntries) {
              for (let i = 0; i < keys.length - CONFIG.maxCacheEntries; i++) {
                delete persistCache[keys[i]];
              }
            }
            localStorage.setItem(CONFIG.cacheKey, JSON.stringify(persistCache));
          } catch { /* quota exceeded */ }
        }, 800);
      }
    }
  }

  // =========================================================================
  // LOCAL DICTIONARY, REGEX & CACHE LOOKUP
  // =========================================================================
  function dictLookup(str) {
    if (Object.prototype.hasOwnProperty.call(UI_DICT, str)) return UI_DICT[str];
    const lower = str.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(UI_DICT_LOWER, lower)) return UI_DICT_LOWER[lower];
    if (str.endsWith(":")) {
      const noColon = lower.slice(0, -1).trim();
      if (Object.prototype.hasOwnProperty.call(UI_DICT_LOWER, noColon)) {
        return UI_DICT_LOWER[noColon] + ":";
      }
    }
    return null;
  }

  function translateDuration(text) {
    let changed = false;
    let res = text.replace(UNIT_RE, (full, num, word) => {
      const base = UNIT_BASE[word];
      const n = parseInt(num, 10);
      if (base === "year" && n > 150) return full;
      changed = true;
      return `${num} ${base}${n === 1 ? "" : "s"}`;
    });
    res = res.replace(TIMES_RE, (_f, num) => {
      changed = true;
      return `${num} ${parseInt(num, 10) === 1 ? "time" : "times"}`;
    });
    if (!changed) return null;
    res = res.replace(AGO_RE, "$1ago");
    res = res.replace(/спустя\s+([^)]+)/, "$1 later");
    res = res.replace(/ред\.\s*/, "edited ");
    return res.replace(INLINE_DATE_RE, (_m, d, mon) => d + MONTH_DICT[mon]);
  }

  function stripTreePrefix(str) {
    const m = str.match(/^((?:\|?-|\|)\s+)(.+)$/);
    return m ? { prefix: m[1], core: m[2] } : { prefix: "", core: str };
  }

  function localLookup(trimmed) {
    const direct = dictLookup(trimmed);
    if (direct !== null) return direct;

    const { prefix, core } = stripTreePrefix(trimmed);
    if (prefix) {
      const inner = localLookup(core);
      if (inner !== null) return prefix + inner;
    }

    for (const [pRu, pEn] of Object.entries(PREFIX_DICT)) {
      if (trimmed.startsWith(pRu)) {
        const rest = trimmed.slice(pRu.length);
        const dur = translateDuration(rest);
        if (dur) return pEn + dur;
        if (!CYRILLIC_RE.test(rest)) return pEn + rest;
      }
    }

    const dm = trimmed.match(DATE_RE);
    if (dm) return trimmed.replace(dm[2], MONTH_DICT[dm[2]]);

    const dur = translateDuration(trimmed);
    if (dur !== null && !CYRILLIC_RE.test(dur)) return dur;

    const norm = normalizeKey(core);
    if (!CYRILLIC_RE.test(norm)) return prefix + norm;

    const cached = cacheGet(norm);
    if (cached !== null) return prefix + cached;

    return null;
  }

  // =========================================================================
  // PRIORITIZED REAL-TIME TRANSLATION QUEUE
  // =========================================================================
  let enabled = true;

  const origTextMap = new WeakMap();
  const origAttrMap = new WeakMap();

  const highQueue = new Map();
  const lowQueue = new Map();
  let flushTimer = null;
  let activeHigh = 0;
  let activeLow = 0;

  function enqueueRemote(text, callback, priority = "high") {
    const norm = normalizeKey(text);
    if (!CYRILLIC_RE.test(norm)) {
      callback(norm);
      return;
    }
    const cached = cacheGet(norm);
    if (cached !== null) {
      callback(cached);
      return;
    }

    if (priority === "high" && lowQueue.has(norm)) {
      const existing = lowQueue.get(norm);
      lowQueue.delete(norm);
      if (!highQueue.has(norm)) highQueue.set(norm, existing);
      else existing.forEach((cb) => highQueue.get(norm).add(cb));
    }

    const target = priority === "high" ? highQueue : lowQueue;
    if (!target.has(norm)) target.set(norm, new Set());
    target.get(norm).add(callback);

    if (!flushTimer) {
      flushTimer = setTimeout(flushQueues, CONFIG.flushDelayMs);
    }
  }

  function pullBatch(queue, maxItems, maxChars) {
    const batch = [];
    let chars = 0;
    for (const [text, callbacks] of queue.entries()) {
      if (batch.length > 0 && (batch.length >= maxItems || chars + text.length > maxChars)) {
        break;
      }
      batch.push({ text, callbacks });
      chars += text.length + 1;
      queue.delete(text);
    }
    return batch;
  }

  function flushQueues() {
    flushTimer = null;
    if (!enabled) return;

    while (activeHigh < CONFIG.highConcurrent && highQueue.size > 0) {
      const batch = pullBatch(highQueue, CONFIG.highBatchMaxItems, CONFIG.highBatchMaxChars);
      if (batch.length) dispatchBatch(batch, "high");
    }

    if (highQueue.size === 0 && activeHigh <= 1) {
      while (activeLow < CONFIG.lowConcurrent && lowQueue.size > 0) {
        const batch = pullBatch(lowQueue, CONFIG.lowBatchMaxItems, CONFIG.lowBatchMaxChars);
        if (batch.length) dispatchBatch(batch, "low");
      }
    }
  }

  function requestTranslate(payload) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: "POST",
        url: "https://translate.googleapis.com/translate_a/single?client=gtx&sl=ru&tl=en&dt=t",
        headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
        data: "q=" + encodeURIComponent(payload),
        onload(res) {
          if (res.status !== 200) return reject(new Error("HTTP " + res.status));
          try {
            const data = JSON.parse(res.responseText);
            resolve(data[0].map((seg) => seg[0]).join(""));
          } catch (e) {
            reject(e);
          }
        },
        onerror: reject,
        ontimeout: reject,
      });
    });
  }

  async function translateBatchItems(batch) {
    const payload = batch.map((b) => b.text).join("\n");
    const full = await requestTranslate(payload);
    const lines = full.split("\n");

    if (lines.length === batch.length) {
      batch.forEach((item, i) => {
        const tr = lines[i].trim();
        if (!tr) return;
        cacheSet(item.text, tr);
        item.callbacks.forEach((cb) => cb(tr));
      });
    } else if (batch.length > 1) {
      const mid = Math.ceil(batch.length / 2);
      await translateBatchItems(batch.slice(0, mid));
      await translateBatchItems(batch.slice(mid));
    } else {
      const tr = full.trim();
      if (!tr) return;
      cacheSet(batch[0].text, tr);
      batch[0].callbacks.forEach((cb) => cb(tr));
    }
  }

  async function dispatchBatch(batch, priority) {
    if (priority === "high") activeHigh++;
    else activeLow++;

    try {
      await translateBatchItems(batch);
    } catch {
      // Leave original text intact on transient network errors
    } finally {
      if (priority === "high") activeHigh--;
      else activeLow--;

      if ((highQueue.size > 0 || lowQueue.size > 0) && !flushTimer) {
        flushTimer = setTimeout(flushQueues, priority === "high" ? 10 : 60);
      }
    }
  }

  // =========================================================================
  // STREAMING DOM TRANSLATION
  // =========================================================================
  const NEVER_SELECTOR = [
    "script", "style", "textarea", "code", "pre", ".c-body", "#rt-en-ui",
    !CONFIG.translateUsernames ? ".u-name, .u-name-col, .nick, .nick-author, .poster_info .nick" : "",
    !CONFIG.translatePosts ? ".postbody, .post_body, .msgtxt, .spoiler_text" : "",
    !CONFIG.translateTitles ? ".tLink, .torTopic, #topic-title, .topictitle, .postLink" : "",
  ].filter(Boolean).join(", ");

  const selectOptionCounts = new WeakMap();
  const observedElements = new WeakMap();

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        io.unobserve(el);
        const nodes = observedElements.get(el);
        if (!nodes) continue;
        observedElements.delete(el);
        nodes.forEach((node) => scheduleNodeRemote(node, "high"));
      }
    },
    { rootMargin: "600px 0px" }
  );

  function applyTextNode(node, origRaw, translatedCore) {
    const lead = origRaw.match(/^\s*/)[0];
    const trail = origRaw.match(/\s*$/)[0];
    const next = lead + translatedCore + trail;
    origTextMap.set(node, { orig: origRaw, translated: next });
    if (enabled && node.nodeValue !== next) {
      node.nodeValue = next;
    }
    if (node.parentElement && !node.parentElement.hasAttribute("translate")) {
      node.parentElement.setAttribute("translate", "no");
    }
  }

  function scheduleNodeRemote(node, priority) {
    const rec = origTextMap.get(node);
    const raw = rec ? rec.orig : node.nodeValue;
    const trimmed = raw.trim();
    if (!trimmed || !CYRILLIC_RE.test(trimmed)) return;

    const { prefix, core } = stripTreePrefix(trimmed);
    enqueueRemote(core, (tr) => applyTextNode(node, raw, prefix + tr), priority);
  }

  function processTextNode(node) {
    const parent = node.parentElement;
    if (!parent || parent.tagName === "TITLE" || parent.closest(NEVER_SELECTOR)) return;

    const existing = origTextMap.get(node);
    if (existing) {
      if (enabled && node.nodeValue !== existing.translated) {
        node.nodeValue = existing.translated;
      }
      return;
    }

    const raw = node.nodeValue;
    const trimmed = raw.trim();
    if (!trimmed || !CYRILLIC_RE.test(trimmed)) return;

    const local = localLookup(trimmed);
    if (local !== null) {
      applyTextNode(node, raw, local);
      return;
    }

    if (parent.tagName === "OPTION") {
      const sel = parent.closest("select");
      let idx = 0;
      if (sel) {
        idx = selectOptionCounts.get(sel) || 0;
        selectOptionCounts.set(sel, idx + 1);
      }
      scheduleNodeRemote(node, idx < 25 ? "high" : "low");
      return;
    }

    const inPost = parent.closest(".post_body, .postbody, .msgtxt");
    if (!inPost) {
      scheduleNodeRemote(node, "high");
    } else {
      const target = parent.closest("td, div, p, li") || parent;
      if (!observedElements.has(target)) {
        observedElements.set(target, []);
        io.observe(target);
      }
      observedElements.get(target).push(node);
    }
  }

  function processAttr(el, attr) {
    if (!el.getAttribute || el.closest(NEVER_SELECTOR)) return;
    const map = origAttrMap.get(el);
    if (map && map.has(attr)) {
      const rec = map.get(attr);
      if (enabled && el.getAttribute(attr) !== rec.translated) {
        el.setAttribute(attr, rec.translated);
      }
      return;
    }

    const val = el.getAttribute(attr);
    if (!val || !CYRILLIC_RE.test(val)) return;
    const trimmed = val.trim();

    const apply = (tr) => {
      if (!origAttrMap.has(el)) origAttrMap.set(el, new Map());
      origAttrMap.get(el).set(attr, { orig: val, translated: tr });
      if (enabled) el.setAttribute(attr, tr);
    };

    const local = localLookup(trimmed);
    if (local !== null) apply(local);
    else enqueueRemote(trimmed, apply, el.tagName === "OPTGROUP" ? "low" : "high");
  }

  function checkElementAttrs(el) {
    if (el.hasAttribute("placeholder")) processAttr(el, "placeholder");
    if (el.tagName === "INPUT" && (el.type === "submit" || el.type === "button")) processAttr(el, "value");
    if (el.tagName === "OPTGROUP" && el.hasAttribute("label")) processAttr(el, "label");
    if (el.hasAttribute("title")) processAttr(el, "title");
  }

  function walkElement(root) {
    if (!root || !enabled) return;
    if (root.nodeType === Node.TEXT_NODE) {
      processTextNode(root);
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE) return;
    if (root.closest && root.closest(NEVER_SELECTOR)) return;

    checkElementAttrs(root);

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        const p = n.parentElement;
        if (!p || p.tagName === "TITLE" || p.closest(NEVER_SELECTOR)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    let n;
    while ((n = walker.nextNode())) processTextNode(n);

    if (root.querySelectorAll) {
      root.querySelectorAll("input[placeholder]").forEach((el) => processAttr(el, "placeholder"));
      root.querySelectorAll('input[type="submit"], input[type="button"]').forEach((el) => processAttr(el, "value"));
      root.querySelectorAll("optgroup[label]").forEach((el) => processAttr(el, "label"));
      root.querySelectorAll("[title]").forEach((el) => processAttr(el, "title"));
    }
  }

  function translateTitle() {
    if (!document.title || !CYRILLIC_RE.test(document.title)) return;
    const parts = document.title.split(" :: ");
    const updated = [...parts];
    parts.forEach((part, idx) => {
      const m = part.match(/^(.*?)\s*\[стр\.\s*(\d+)\]$/);
      const name = (m ? m[1] : part).trim();
      const suffix = m ? ` [page ${m[2]}]` : "";
      if (!CYRILLIC_RE.test(name)) {
        updated[idx] = name + suffix;
        return;
      }
      const local = localLookup(name);
      if (local !== null) {
        updated[idx] = local + suffix;
      } else {
        enqueueRemote(
          name,
          (tr) => {
            updated[idx] = tr + suffix;
            if (enabled) document.title = updated.join(" :: ");
          },
          "high"
        );
      }
    });
    document.title = updated.join(" :: ");
  }

  // =========================================================================
  // FLOATING FLAG TOGGLE + CACHE ICON
  // =========================================================================
  function updateToggleButton(btn) {
    btn.innerHTML = enabled ? UK_FLAG_SVG : RU_FLAG_SVG;
    btn.title = enabled
      ? "English active — click to show original Russian"
      : "Original Russian — click to translate to English";
  }

  function toggleLanguage() {
    enabled = !enabled;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())) {
      const rec = origTextMap.get(n);
      if (rec) n.nodeValue = enabled ? rec.translated : rec.orig;
    }
    document.querySelectorAll("*").forEach((el) => {
      const map = origAttrMap.get(el);
      if (!map) return;
      for (const [attr, rec] of map.entries()) {
        el.setAttribute(attr, enabled ? rec.translated : rec.orig);
      }
    });
    if (enabled) walkElement(document.body);
    const btn = document.getElementById("rt-en-toggle");
    if (btn) updateToggleButton(btn);
  }

  function mountControls() {
    if (!document.body || document.getElementById("rt-en-ui")) return;

    const style = document.createElement("style");
    style.textContent = `
      #rt-en-ui {
        position: fixed; right: 12px; bottom: 12px; z-index: 99999;
        display: flex; align-items: center; gap: 4px; padding: 4px;
        background: rgba(24, 24, 24, 0.9); border: 1px solid #3a3a3a;
        border-radius: 6px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
        opacity: 0.72; transition: opacity 0.15s ease;
      }
      #rt-en-ui:hover { opacity: 1; }
      #rt-en-ui button {
        display: flex; align-items: center; justify-content: center;
        width: 28px; height: 24px; padding: 0; margin: 0;
        background: transparent; color: #ccc; border: none;
        border-radius: 4px; cursor: pointer; transition: background 0.12s, color 0.12s;
      }
      #rt-en-ui button:hover { background: #333; color: #fff; }
      #rt-en-clear:hover { color: #ff6b6b !important; }
    `;
    (document.head || document.documentElement).appendChild(style);

    const box = document.createElement("div");
    box.id = "rt-en-ui";
    box.setAttribute("translate", "no");

    const toggle = document.createElement("button");
    toggle.id = "rt-en-toggle";
    updateToggleButton(toggle);
    toggle.onclick = toggleLanguage;

    const clear = document.createElement("button");
    clear.id = "rt-en-clear";
    clear.innerHTML = TRASH_ICON_SVG;
    clear.onmouseenter = () => {
      const count = Object.keys(persistCache).length;
      clear.title = `Clear translation cache (${count.toLocaleString()} saved)`;
    };
    clear.onclick = () => {
      localStorage.removeItem(CONFIG.cacheKey);
      location.reload();
    };

    box.append(toggle, clear);
    document.body.appendChild(box);
  }

  // =========================================================================
  // STREAMING OBSERVER (attached immediately at document-start)
  // =========================================================================
  const observer = new MutationObserver((mutations) => {
    if (!enabled) return;
    for (const m of mutations) {
      for (const node of m.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE && node.tagName === "TITLE") {
          translateTitle();
        } else {
          walkElement(node);
        }
      }
    }
  });

  observer.observe(document.documentElement, { childList: true, subtree: true });
  walkElement(document.documentElement);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      mountControls();
      translateTitle();
      walkElement(document.body);
    });
  } else {
    mountControls();
    translateTitle();
  }
})();
