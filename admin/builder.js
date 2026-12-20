(() => {
  "use strict";

  const rootId = "menuBuilderRoot";

  const supabaseClient = window.supabase.createClient(
    window.RATTATUY_SUPABASE_URL,
    window.RATTATUY_SUPABASE_PUBLISHABLE_KEY
  );

  const $ = (id) => document.getElementById(id);

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);

  const ruDate = (s) =>
    s ? new Date(`${s}T00:00:00`).toLocaleDateString("ru-RU") : "";

  const dayNames = [
    "Понедельник",
    "Вторник",
    "Среда",
    "Четверг",
    "Пятница"
  ];

  let weeks = [];
  let selectedWeek = null;
  let selectedDay = 1;
  let dishes = [];
  let items = [];
  let loaded = false;

  function styles() {
    if ($("menuBuilderStyles")) return;

    const s = document.createElement("style");
    s.id = "menuBuilderStyles";

    s.textContent = `
      #${rootId} {
        max-width: 1180px;
        margin: 0 auto;
      }

      .mb-head {
        display: flex;
        gap: 14px;
        align-items: end;
        justify-content: space-between;
        flex-wrap: wrap;
        margin-bottom: 18px;
      }

      .mb-head h2 {
        margin: 0 0 6px;
      }

      .mb-muted {
        color: #71858b;
      }

      .mb-panel {
        background: #fff;
        border: 1px solid #dcebed;
        border-radius: 16px;
        padding: 18px;
        margin: 14px 0;
        box-shadow: 0 5px 18px #164c5708;
      }

      .mb-row {
        display: flex;
        gap: 10px;
        align-items: center;
        flex-wrap: wrap;
      }

      .mb-row input,
      .mb-row select,
      .mb-form input,
      .mb-form select,
      .mb-form textarea {
        font: inherit;
        border: 1px solid #d5e6e9;
        border-radius: 10px;
        padding: 11px 12px;
        min-height: 42px;
        max-width: 100%;
        background: #fff;
      }

      .mb-row input[type=date] {
        min-width: 170px;
      }

      .mb-btn {
        border: 0;
        border-radius: 10px;
        padding: 11px 15px;
        font-weight: 700;
        cursor: pointer;
        background: #eaf6f6;
        color: #176b76;
      }

      .mb-btn.primary {
        background: #1596a0;
        color: white;
      }

      .mb-btn.danger {
        background: #fff0f0;
        color: #ad4141;
      }

      .mb-btn:disabled {
        opacity: .55;
        cursor: wait;
      }

      .mb-days {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        margin: 18px 0;
      }

      .mb-day {
        border: 1px solid #cfe5e8;
        background: #f5fbfb;
        color: #276b74;
        border-radius: 12px;
        padding: 11px 16px;
        font-weight: 700;
        cursor: pointer;
      }

      .mb-day.active {
        background: #159eaa;
        color: #fff;
        border-color: #159eaa;
      }

      .mb-status {
        font-size: 13px;
        font-weight: 700;
        padding: 7px 10px;
        border-radius: 30px;
        background: #fff3d8;
        color: #8a6413;
      }

      .mb-status.live {
        background: #e2f7ed;
        color: #14764a;
      }

      .mb-table-wrap {
        overflow: auto;
      }

      .mb-table {
        width: 100%;
        border-collapse: collapse;
        min-width: 650px;
      }

      .mb-table th,
      .mb-table td {
        text-align: left;
        padding: 11px 9px;
        border-bottom: 1px solid #edf2f3;
        vertical-align: middle;
      }

      .mb-table th {
        font-size: 12px;
        color: #71858b;
        text-transform: uppercase;
      }

      .mb-table input {
        width: 100%;
        min-width: 70px;
        border: 1px solid #dcebed;
        border-radius: 8px;
        padding: 8px;
        font: inherit;
      }

      .mb-table .mb-name {
        min-width: 180px;
      }

      .mb-actions {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
      }

      .mb-form {
        display: grid;
        grid-template-columns: 2fr 1fr 1fr 1fr auto;
        gap: 9px;
        align-items: end;
      }

      .mb-form label {
        display: block;
        font-size: 12px;
        color: #71858b;
        margin: 0 0 5px;
      }

      .mb-form input,
      .mb-form select {
        width: 100%;
      }

      .mb-notice {
        padding: 12px 14px;
        border-radius: 10px;
        background: #eef9fa;
        color: #386b72;
        margin: 12px 0;
      }

      .mb-error {
        background: #fff0f0;
        color: #9e3434;
      }

      @media(max-width:760px) {
        .mb-form {
          grid-template-columns: 1fr 1fr;
        }

        .mb-form .wide {
          grid-column: 1/-1;
        }

        .mb-panel {
          padding: 13px;
        }
      }
    `;

    document.head.appendChild(s);
  }

  function renderShell() {
    const root = $(rootId);

    root.innerHTML = `
      <div class="mb-head">
        <div>
          <h2>Конструктор недельного меню</h2>
          <div class="mb-muted">
            Выберите неделю, затем заполните каждый день отдельно.
          </div>
        </div>

        <span id="mbPublishStatus" class="mb-status">
          Черновик
        </span>
      </div>

      <section class="mb-panel">
        <div class="mb-row">

          <label>
            <b>Неделя с понедельника:</b><br>
            <input id="mbWeekDate" type="date">
          </label>

          <button id="mbCreateWeek" class="mb-btn primary">
            ＋ Создать неделю
          </button>

          <label>
            <b>Открыть сохранённую неделю:</b><br>
            <select id="mbWeekSelect">
              <option value="">Выберите неделю…</option>
            </select>
          </label>

          <button id="mbPublish" class="mb-btn" disabled>
            Опубликовать неделю
          </button>

          <button id="mbUnpublish" class="mb-btn" disabled>
            Снять с публикации
          </button>

        </div>

        <div id="mbNotice" class="mb-notice">
          Сначала создайте неделю или выберите существующую.
        </div>
      </section>

      <section id="mbEditor" hidden>

        <div class="mb-days" id="mbDays"></div>

        <div class="mb-panel">

          <div class="mb-head">
            <div>
              <h2 id="mbDayTitle">Понедельник</h2>

              <div class="mb-muted">
                Позиции этого дня будут показаны посетителям после публикации недели.
              </div>
            </div>

            <button id="mbAddCustom" class="mb-btn">
              ＋ Добавить пустую строку
            </button>
          </div>

          <div class="mb-table-wrap">
            <table class="mb-table">

              <thead>
                <tr>
                  <th>Раздел</th>
                  <th>Наименование</th>
                  <th>Вес</th>
                  <th>Цена</th>
                  <th>Действия</th>
                </tr>
              </thead>

              <tbody id="mbItems">
                <tr>
                  <td colspan="5">Загружаем…</td>
                </tr>
              </tbody>

            </table>
          </div>

        </div>

        <div class="mb-panel">

          <h3>Добавить блюдо из библиотеки</h3>

          <div class="mb-form">

            <div class="wide">
              <label>Блюдо</label>
              <select id="mbDish">
                <option value="">Загрузка библиотеки…</option>
              </select>
            </div>

            <div>
              <label>Раздел меню</label>
              <input id="mbCategory" placeholder="Например, Первые блюда">
            </div>

            <div>
              <label>Цена, ₽</label>
              <input id="mbPrice" type="number" min="0" step="0.01" placeholder="Цена">
            </div>

            <div>
              <label>Вес</label>
              <input id="mbWeight" placeholder="300 г">
            </div>

            <button id="mbAddDish" class="mb-btn primary">
              Добавить
            </button>

          </div>

          <p class="mb-muted">
            Цена и вес копируются из библиотеки как стартовые значения.
            Перед публикацией их можно проверить и изменить в строке меню.
          </p>

        </div>

      </section>
    `;
  }

  function notice(message, error = false) {
    const el = $("mbNotice");

    if (!el) return;

    el.textContent = message;
    el.classList.toggle("mb-error", error);
  }

  function mondayOf(dateValue) {
    const d = new Date(`${dateValue}T00:00:00`);

    return Number.isNaN(d.getTime())
      ? null
      : d.getDay() === 0
        ? new Date(d.getFullYear(), d.getMonth(), d.getDate() - 6)
        : new Date(
            d.getFullYear(),
            d.getMonth(),
            d.getDate() - (d.getDay() - 1)
          );
  }

  function dateString(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  async function loadWeeks() {
    const { data, error } = await supabaseClient
      .from("menu_weeks")
      .select("id,week_start,title,is_published")
      .order("week_start", { ascending: false });

    if (error) {
      notice(`Не удалось загрузить недели: ${error.message}`, true);
      return;
    }

    weeks = data || [];

    $("mbWeekSelect").innerHTML =
      '<option value="">Выберите неделю…</option>' +
      weeks.map(w =>
        `<option value="${w.id}">
          ${ruDate(w.week_start)}${w.is_published ? " · опубликована" : " · черновик"}
        </option>`
      ).join("");
  }

  async function loadDishes() {
    const all = [];

    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabaseClient
        .from("food_library")
        .select("id,name,category,weight,current_price")
        .order("name")
        .range(from, from + 999);

      if (error) {
        notice(`Не удалось загрузить библиотеку блюд: ${error.message}`, true);
        return;
      }

      all.push(...(data || []));

      if (!data || data.length < 1000) break;
    }

    dishes = all;

    $("mbDish").innerHTML =
      '<option value="">Выберите блюдо…</option>' +
      dishes.map(d =>
        `<option value="${d.id}">
          ${esc(d.name)}${d.weight ? ` · ${esc(d.weight)}` : ""}
        </option>`
      ).join("");

    $("mbDish").addEventListener("change", () => {
      const d = dishes.find(
        x => String(x.id) === $("mbDish").value
      );

      if (!d) return;

      $("mbCategory").value = d.category || "";
      $("mbWeight").value = d.weight || "";
      $("mbPrice").value = d.current_price ?? "";
    });
  }

  async function openWeek(id) {
    selectedWeek = weeks.find(
      w => String(w.id) === String(id)
    ) || null;

    if (!selectedWeek) {
      $("mbEditor").hidden = true;
      return;
    }

    $("mbEditor").hidden = false;

    $("mbPublishStatus").textContent =
      selectedWeek.is_published ? "Опубликована" : "Черновик";

    $("mbPublishStatus").classList.toggle(
      "live",
      selectedWeek.is_published
    );

    $("mbPublish").disabled = selectedWeek.is_published;
    $("mbUnpublish").disabled = !selectedWeek.is_published;

    $("mbDays").innerHTML = dayNames.map((n, i) =>
      `<button class="mb-day ${i + 1 === selectedDay ? "active" : ""}"
        data-day="${i + 1}">${n}</button>`
    ).join("");

    $("mbDays").querySelectorAll("[data-day]").forEach(b => {
      b.addEventListener("click", () => {
        selectedDay = Number(b.dataset.day);
        openDay();
      });
    });

    await openDay();
  }

  async function openDay() {
    const start = new Date(`${selectedWeek.week_start}T00:00:00`);

    const currentDate = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() + selectedDay - 1
    );

    $("mbDayTitle").textContent =
      `${dayNames[selectedDay - 1]} · ${ruDate(dateString(currentDate))}`;

    $("mbDays").querySelectorAll("[data-day]").forEach(b => {
      b.classList.toggle(
        "active",
        Number(b.dataset.day) === selectedDay
      );
    });

    $("mbItems").innerHTML =
      '<tr><td colspan="5">Загружаем позиции…</td></tr>';

    const { data, error } = await supabaseClient
      .from("menu_items")
      .select("id,category,name,weight,price,details,sort_order,is_published")
      .eq("week_id", selectedWeek.id)
      .eq("menu_type", "weekday")
      .eq("weekday", selectedDay)
      .order("sort_order")
      .order("id");

    if (error) {
      $("mbItems").innerHTML =
        `<tr><td colspan="5">${esc(error.message)}</td></tr>`;
      return;
    }

    items = data || [];

    renderItems();
  }

  function renderItems() {
    if (!items.length) {
      $("mbItems").innerHTML = `
        <tr>
          <td colspan="5" class="mb-muted">
            На этот день пока ничего не добавлено.
          </td>
        </tr>
      `;
      return;
    }

    $("mbItems").innerHTML = items.map(it => `
      <tr data-id="${it.id}">

        <td>
          <input data-field="category"
            value="${esc(it.category || "")}"
            aria-label="Раздел">
        </td>

        <td>
          <input class="mb-name"
            data-field="name"
            value="${esc(it.name)}"
            aria-label="Наименование">
        </td>

        <td>
          <input data-field="weight"
            value="${esc(it.weight || "")}"
            aria-label="Вес">
        </td>

        <td>
          <input data-field="price"
            value="${esc(it.price || "")}"
            aria-label="Цена">
        </td>

        <td>
          <div class="mb-actions">
            <button class="mb-btn" data-save="${it.id}">
              Сохранить
            </button>

            <button class="mb-btn danger" data-delete="${it.id}">
              Удалить
            </button>
          </div>
        </td>

      </tr>
    `).join("");

    $("mbItems").querySelectorAll("[data-save]").forEach(b => {
      b.addEventListener("click", () => saveItem(b.dataset.save));
    });

    $("mbItems").querySelectorAll("[data-delete]").forEach(b => {
      b.addEventListener("click", () => deleteItem(b.dataset.delete));
    });
  }

  function rowPayload(row) {
    const get = field =>
      row.querySelector(`[data-field="${field}"]`).value.trim();

    return {
      category: get("category") || null,
      name: get("name"),
      weight: get("weight") || null,
      price: get("price") || null
    };
  }

  async function saveItem(id) {
    const row = $("mbItems").querySelector(`tr[data-id="${id}"]`);
    const payload = rowPayload(row);

    if (!payload.name) {
      alert("Укажите название блюда.");
      return;
    }

    const { error } = await supabaseClient
      .from("menu_items")
      .update(payload)
      .eq("id", id);

    if (error) {
      alert(`Не удалось сохранить: ${error.message}`);
      return;
    }

    notice("Изменения сохранены.");

    await openDay();
  }

  async function deleteItem(id) {
    const it = items.find(x => String(x.id) === String(id));

    if (!it || !confirm(`Удалить «${it.name}» из этого дня?`)) {
      return;
    }

    const { error } = await supabaseClient
      .from("menu_items")
      .delete()
      .eq("id", id);

    if (error) {
      alert(`Не удалось удалить: ${error.message}`);
      return;
    }

    await openDay();
  }

  async function addItem(payload) {
    if (!selectedWeek) return;

    const nextOrder = items.reduce(
      (m, x) => Math.max(m, Number(x.sort_order) || 0),
      0
    ) + 10;

    const { error } = await supabaseClient
      .from("menu_items")
      .insert({
        menu_type: "weekday",
        week_id: selectedWeek.id,
        weekday: selectedDay,
        category: payload.category || null,
        name: payload.name,
        weight: payload.weight || null,
        price: payload.price || null,
        details: null,
        sort_order: nextOrder,
        is_published: true
      });

    if (error) {
      alert(`Не удалось добавить позицию: ${error.message}`);
      return;
    }

    await openDay();

    notice("Блюдо добавлено в меню.");
  }

  async function publish(value) {
    if (!selectedWeek) return;

    const message = value
      ? "Опубликовать всю неделю? Посетители увидят все сохранённые позиции этой недели."
      : "Снять неделю с публикации? Посетители перестанут её видеть.";

    if (!confirm(message)) return;

    const { error } = await supabaseClient
      .from("menu_weeks")
      .update({ is_published: value })
      .eq("id", selectedWeek.id);

    if (error) {
      alert(`Не удалось изменить публикацию: ${error.message}`);
      return;
    }

    selectedWeek.is_published = value;

    weeks = weeks.map(w =>
      w.id === selectedWeek.id
        ? { ...w, is_published: value }
        : w
    );

    const option = $("mbWeekSelect").querySelector(
      `option[value="${selectedWeek.id}"]`
    );

    if (option) {
      option.textContent =
        `${ruDate(selectedWeek.week_start)}${value ? " · опубликована" : " · черновик"}`;
    }

    $("mbPublishStatus").textContent =
      value ? "Опубликована" : "Черновик";

    $("mbPublishStatus").classList.toggle("live", value);

    $("mbPublish").disabled = value;
    $("mbUnpublish").disabled = !value;

    notice(
      value
        ? "Неделя опубликована. Теперь её увидят посетители сайта."
        : "Публикация снята."
    );
  }

  async function createWeek() {
    const raw = $("mbWeekDate").value;

    if (!raw) {
      alert("Выберите дату понедельника.");
      return;
    }

    const monday = mondayOf(raw);

    if (!monday || dateString(monday) !== raw) {
      alert("Выберите именно понедельник.");
      return;
    }

    const { data, error } = await supabaseClient
      .from("menu_weeks")
      .insert({
        week_start: raw,
        is_published: false
      })
      .select("id,week_start,title,is_published")
      .single();

    if (error) {
      alert(`Не удалось создать неделю: ${error.message}`);
      return;
    }

    await loadWeeks();

    $("mbWeekSelect").value = String(data.id);

    await openWeek(data.id);

    notice(
      "Неделя создана как черновик. Теперь заполняйте дни по очереди."
    );
  }

  async function addCustom() {
    const name = prompt("Название блюда или позиции:");

    if (!name || !name.trim()) return;

    const category =
      prompt("Раздел меню (можно оставить пустым):") || "";

    const weight =
      prompt("Вес / объём (можно оставить пустым):") || "";

    const price =
      prompt("Цена (можно оставить пустым):") || "";

    await addItem({
      name: name.trim(),
      category: category.trim(),
      weight: weight.trim(),
      price: price.trim()
    });
  }

  async function init() {
    styles();

    const host = $("placeholderSection");

    if (!host) return;

    // Не удаляем старые элементы админки,
    // на которые может ссылаться admin.js.
    if (!$(rootId)) {
      host.insertAdjacentHTML(
        "beforeend",
        `<div id="${rootId}">
          <div class="mb-panel">Загружаем конструктор…</div>
        </div>`
      );
    }

    renderShell();

    const { data: { session } } =
      await supabaseClient.auth.getSession();

    if (!session) {
      notice("Сначала войдите в панель администратора.", true);
      return;
    }

    await loadWeeks();
    await loadDishes();

    $("mbCreateWeek").addEventListener("click", createWeek);

    $("mbWeekSelect").addEventListener("change", e => {
      openWeek(e.target.value);
    });

    $("mbPublish").addEventListener("click", () => publish(true));

    $("mbUnpublish").addEventListener("click", () => publish(false));

    $("mbAddDish").addEventListener("click", async () => {
      const d = dishes.find(
        x => String(x.id) === $("mbDish").value
      );

      if (!d) {
        alert("Сначала выберите блюдо из библиотеки.");
        return;
      }

      await addItem({
        name: d.name,
        category: $("mbCategory").value,
        weight: $("mbWeight").value,
        price: $("mbPrice").value
      });
    });

    $("mbAddCustom").addEventListener("click", addCustom);

    loaded = true;
  }

  document.addEventListener("click", async e => {
    const nav = e.target.closest(
      '.nav-item[data-section="builder"]'
    );

    if (!nav) return;

    if (!loaded) {
      await init();
    }
  });

})();
