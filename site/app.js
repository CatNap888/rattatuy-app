(() => {
  "use strict";

  const SUPABASE_URL = "https://ibcfeuxtadsvgtdiuctw.supabase.co";
  const SUPABASE_KEY = "sb_publishable_nyI8spfqqpd9s-lQWvKhuw_0BPAa3QR";

  const loadSupabase = () => new Promise((resolve, reject) => {
    if (window.supabase?.createClient) return resolve(window.supabase);
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
    script.onload = () => window.supabase?.createClient
      ? resolve(window.supabase)
      : reject(new Error("Не удалось загрузить библиотеку Supabase."));
    script.onerror = () => reject(new Error("Не удалось загрузить библиотеку Supabase. Проверьте подключение к интернету."));
    document.head.appendChild(script);
  });

  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[ch]);

  const dateRu = value => {
    if (!value) return "";
    const d = new Date(`${value}T00:00:00`);
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("ru-RU");
  };

  function addStyles() {
    if (document.getElementById("rattatuy-catalog-styles")) return;
    const style = document.createElement("style");
    style.id = "rattatuy-catalog-styles";
    style.textContent = `
      .rt-catalog{margin-top:24px}
      .rt-catalog-top{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;margin:18px 0}
      .rt-catalog-search{flex:1 1 240px;min-height:48px;border:1px solid #dceef0;border-radius:14px;padding:0 15px;font:inherit;outline:none}
      .rt-catalog-search:focus{border-color:#20b8c9;box-shadow:0 0 0 3px #20b8c922}
      .rt-catalog-count{color:#60777d;font-size:13px}
      .rt-catalog-groups{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 18px}
      .rt-catalog-chip{border:1px solid #ccebef;background:#f1fcfd;color:#087f91;border-radius:99px;padding:9px 13px;font-weight:700;cursor:pointer}
      .rt-catalog-chip.active{background:#20b8c9;color:white;border-color:#20b8c9}
      .rt-catalog-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(245px,1fr));gap:12px}
      .rt-food{background:white;border:1px solid #dceef0;border-radius:16px;padding:15px;box-shadow:0 5px 18px rgba(15,92,105,.06)}
      .rt-food h3{margin:0 0 10px;font-size:16px;line-height:1.35}
      .rt-food-meta{display:flex;justify-content:space-between;gap:12px;align-items:center;color:#60777d;font-size:13px}
      .rt-food-price{font-weight:800;color:#087f91;white-space:nowrap}
      .rt-food-date{font-size:11px;color:#82969b;margin-top:8px}
      .rt-catalog-status{padding:18px;border-radius:14px;background:#eafafd;color:#315d65;line-height:1.5}
      .rt-catalog-foot{font-size:12px;color:#71878d;margin:16px 0}
      @media(max-width:540px){.rt-catalog-list{grid-template-columns:1fr}}
    `;
    document.head.appendChild(style);
  }

  async function getAllFoods(client) {
    const pageSize = 500;
    let from = 0;
    let all = [];
    while (true) {
      const { data, error } = await client
        .from("food_library")
        .select("id,name,category,weight,current_price,price_date")
        .order("category", { ascending: true })
        .order("name", { ascending: true })
        .range(from, from + pageSize - 1);
      if (error) throw error;
      all = all.concat(data || []);
      if (!data || data.length < pageSize) break;
      from += pageSize;
    }
    return all;
  }

  function init() {
    const menuSection = document.querySelector("#menu");
    const preview = menuSection?.querySelector(".menu-preview");
    if (!menuSection || !preview) return;

    addStyles();
    const warning = menuSection.querySelector(".sample-warning");
    if (warning) warning.textContent = "Каталог содержит блюда из базы «Раттатуя». Наличие в сегодняшнем меню уточняйте отдельно.";

    const catalog = document.createElement("div");
    catalog.className = "rt-catalog";
    catalog.innerHTML = `
      <div class="rt-catalog-top">
        <input class="rt-catalog-search" type="search" placeholder="Найти блюдо…" aria-label="Поиск по блюдам">
        <span class="rt-catalog-count">Загружаем каталог…</span>
      </div>
      <div class="rt-catalog-groups" aria-label="Категории блюд"></div>
      <div class="rt-catalog-list"></div>
      <p class="rt-catalog-foot">Цены показаны только при наличии подтверждённой последней записи в базе. Каталог не является актуальным меню на конкретный день и не оформляет заказы.</p>
    `;
    preview.replaceWith(catalog);

    const search = catalog.querySelector(".rt-catalog-search");
    const count = catalog.querySelector(".rt-catalog-count");
    const groups = catalog.querySelector(".rt-catalog-groups");
    const list = catalog.querySelector(".rt-catalog-list");
    let foods = [];
    let activeCategory = "Все";

    function render() {
      const term = search.value.trim().toLocaleLowerCase("ru");
      const filtered = foods.filter(food => {
        const matchesCategory = activeCategory === "Все" || (food.category || "Без категории") === activeCategory;
        const haystack = `${food.name} ${food.category || ""} ${food.weight || ""}`.toLocaleLowerCase("ru");
        return matchesCategory && haystack.includes(term);
      });
      count.textContent = `Показано ${filtered.length} из ${foods.length} блюд`;
      list.innerHTML = filtered.length ? filtered.map(food => `
        <article class="rt-food">
          <h3>${esc(food.name)}</h3>
          <div class="rt-food-meta">
            <span>${esc(food.weight || "Вес не указан")}</span>
            <span class="rt-food-price">${food.current_price !== null && food.current_price !== undefined ? `${esc(food.current_price)} ₽` : "Цена уточняется"}</span>
          </div>
          ${food.price_date ? `<div class="rt-food-date">Последняя подтверждённая цена: ${esc(dateRu(food.price_date))}</div>` : ""}
        </article>
      `).join("") : `<div class="rt-catalog-status">Ничего не найдено. Попробуйте изменить запрос или выбрать другую категорию.</div>`;
    }

    search.addEventListener("input", render);

    (async () => {
      try {
        const supabase = await loadSupabase();
        const client = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
        foods = await getAllFoods(client);
        const categories = ["Все", ...new Set(foods.map(f => f.category || "Без категории"))];
        groups.innerHTML = categories.map(category => `
          <button type="button" class="rt-catalog-chip${category === "Все" ? " active" : ""}">${esc(category)}</button>
        `).join("");
        [...groups.children].forEach(button => {
          button.addEventListener("click", () => {
            activeCategory = button.textContent;
            [...groups.children].forEach(b => b.classList.toggle("active", b === button));
            render();
          });
        });
        render();
      } catch (error) {
        console.error("Rattatuy catalog:", error);
        count.textContent = "Не удалось загрузить каталог";
        groups.innerHTML = "";
        list.innerHTML = `<div class="rt-catalog-status">Каталог пока недоступен. Возможно, для таблицы food_library ещё не включено публичное чтение в Supabase (RLS).<br><small>${esc(error.message || "Неизвестная ошибка")}</small></div>`;
      }
    })();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
