(() => {
  const $ = (id) => document.getElementById(id);
  const client = window.supabase.createClient(
    window.RATTATUY_SUPABASE_URL,
    window.RATTATUY_SUPABASE_PUBLISHABLE_KEY
  );

  let dishes = [];
  let toastTimer;

  const loginView = $('loginView');
  const appView = $('appView');

  const esc = (value = '') =>
    String(value).replace(/[&<>"']/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[c]));

  const showToast = (message) => {
    const el = $('toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  };

  const showLogin = () => {
    loginView.hidden = false;
    appView.hidden = true;
  };

  const showApp = (email) => {
    loginView.hidden = true;
    appView.hidden = false;
    $('userEmail').textContent = email || 'Администратор';
  };

  async function checkAdmin() {
    const { data: { session } } = await client.auth.getSession();

    if (!session) {
      showLogin();
      return;
    }

    const { data, error } = await client
      .from('admin_users')
      .select('user_id')
      .eq('user_id', session.user.id)
      .maybeSingle();

    if (error || !data) {
      await client.auth.signOut();
      showLogin();
      $('loginError').textContent =
        'У этой учётной записи нет прав администратора.';
      return;
    }

    showApp(session.user.email);
    await loadDishes();
  }

  $('loginForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    $('loginError').textContent = '';

    const button = $('loginForm').querySelector('button');
    button.disabled = true;
    button.textContent = 'Входим…';

    const { data, error } = await client.auth.signInWithPassword({
      email: $('email').value.trim(),
      password: $('password').value
    });

    button.disabled = false;
    button.textContent = 'Войти в панель';

    if (error) {
      $('loginError').textContent =
        error.message === 'Invalid login credentials'
          ? 'Неверная почта или пароль.'
          : error.message;
      return;
    }

    const { data: admin, error: adminError } = await client
      .from('admin_users')
      .select('user_id')
      .eq('user_id', data.user.id)
      .maybeSingle();

    if (adminError || !admin) {
      await client.auth.signOut();
      $('loginError').textContent =
        'Вход выполнен, но эта учётная запись не добавлена в список администраторов.';
      return;
    }

    showApp(data.user.email);
    await loadDishes();
  });

  $('logoutBtn').addEventListener('click', async () => {
    await client.auth.signOut();
    showLogin();
  });

  client.auth.onAuthStateChange((_event, session) => {
    if (!session) showLogin();
  });

  // Загрузка всего каталога, включая записи после первой тысячи.
  async function loadDishes() {
    $('dishGrid').innerHTML =
      '<div class="loading">Загружаем библиотеку…</div>';

    const pageSize = 1000;
    const allDishes = [];

    for (let from = 0; ; from += pageSize) {
      const { data, error } = await client
        .from('food_library')
        .select('*')
        .order('name', { ascending: true })
        .order('id', { ascending: true })
        .range(from, from + pageSize - 1);

      if (error) {
        $('dishGrid').innerHTML = `
          <div class="empty">
            Не удалось загрузить библиотеку.<br>
            <small>${esc(error.message)}</small>
          </div>`;

        $('libraryNotice').hidden = false;
        $('libraryNotice').textContent =
          'Не удалось полностью загрузить библиотеку. Проверьте подключение и права доступа.';
        return;
      }

      allDishes.push(...(data || []));

      if (!data || data.length < pageSize) break;
    }

    $('libraryNotice').hidden = true;
    dishes = allDishes;
    renderDishes();
  }

  function renderDishes() {
    const query = $('searchInput').value
      .trim()
      .toLocaleLowerCase('ru');

    const category = $('categoryFilter').value;

    const filtered = dishes.filter(d =>
      (!category || d.category === category) &&
      (!query || [d.name, d.details, d.category]
        .some(v => (v || '').toLocaleLowerCase('ru').includes(query)))
    );

    $('dishCount').textContent = dishes.length;

    $('noPriceCount').textContent = dishes.filter(d =>
      d.current_price === null || d.current_price === undefined
    ).length;

    const cats = [...new Set(
      dishes.map(d => d.category).filter(Boolean)
    )].sort((a, b) => a.localeCompare(b, 'ru'));

    $('categoryCount').textContent = cats.length;

    const current = $('categoryFilter').value;

    $('categoryFilter').innerHTML =
      '<option value="">Все категории</option>' +
      cats.map(c =>
        `<option value="${esc(c)}">${esc(c)}</option>`
      ).join('');

    $('categoryFilter').value = current;

    $('categoryOptions').innerHTML = cats.map(c =>
      `<option value="${esc(c)}"></option>`
    ).join('');

    if (!filtered.length) {
      $('dishGrid').innerHTML = `
        <div class="empty">
          ${dishes.length
            ? 'По вашему запросу ничего не найдено.'
            : 'Библиотека пока пуста.'}
        </div>`;
      return;
    }

    $('dishGrid').innerHTML = filtered.map(d => `
      <article class="dish-card">
        <div class="dish-top">
          <div>
            <h3>${esc(d.name)}</h3>
            ${d.category
              ? `<span class="category-pill">${esc(d.category)}</span>`
              : ''}
          </div>
        </div>

        <p class="dish-details">
          ${esc(d.details || 'Состав пока не указан')}
        </p>

        <div class="dish-meta">
          <span>${esc(d.weight || 'Вес не указан')}</span>
          <span class="dish-price">
            ${d.current_price == null
              ? 'Цена не указана'
              : `${esc(d.current_price)} ₽`}
          </span>
        </div>

        <div class="dish-meta" style="border:0;padding-top:5px">
          <span>
            ${d.price_date
              ? `Цена от ${esc(d.price_date)}`
              : 'Дата цены не подтверждена'}
          </span>
          <span></span>
        </div>

        <div class="dish-actions">
          <button data-edit="${d.id}">Изменить</button>
          <button data-history="${d.id}">История цен</button>
          <button class="delete" data-delete="${d.id}">Удалить</button>
        </div>
      </article>
    `).join('');

    $('dishGrid').querySelectorAll('[data-edit]').forEach(b =>
      b.addEventListener('click', () => openDish(b.dataset.edit))
    );

    $('dishGrid').querySelectorAll('[data-history]').forEach(b =>
      b.addEventListener('click', () => openHistory(b.dataset.history))
    );

    $('dishGrid').querySelectorAll('[data-delete]').forEach(b =>
      b.addEventListener('click', () => deleteDish(b.dataset.delete))
    );
  }

  $('searchInput').addEventListener('input', renderDishes);
  $('categoryFilter').addEventListener('change', renderDishes);
  $('refreshBtn').addEventListener('click', loadDishes);

  const dialog = $('dishDialog');

  function openDish(id = null) {
    const d = id
      ? dishes.find(x => String(x.id) === String(id))
      : null;

    $('dishForm').reset();
    $('formError').textContent = '';
    $('dishId').value = d?.id || '';
    $('dialogTitle').textContent =
      d ? 'Редактировать блюдо' : 'Новое блюдо';

    $('dishName').value = d?.name || '';
    $('dishCategory').value = d?.category || '';
    $('dishWeight').value = d?.weight || '';
    $('dishDetails').value = d?.details || '';
    $('dishPrice').value = d?.current_price ?? '';
    $('priceDate').value = d?.price_date || '';
    $('priceSource').value = d?.price_source || '';

    dialog.showModal();
  }

  $('addDishBtn').addEventListener('click', () => openDish());
  $('closeDialog').addEventListener('click', () => dialog.close());
  $('cancelDish').addEventListener('click', () => dialog.close());

  $('dishForm').addEventListener('submit', async e => {
    e.preventDefault();
    $('formError').textContent = '';

    const id = $('dishId').value;
    const priceRaw = $('dishPrice').value;

    const payload = {
      name: $('dishName').value.trim(),
      category: $('dishCategory').value.trim() || null,
      weight: $('dishWeight').value.trim() || null,
      details: $('dishDetails').value.trim() || null,
      current_price: priceRaw === '' ? null : Number(priceRaw),
      price_date: $('priceDate').value || null,
      price_source: $('priceSource').value.trim() || null
    };

    if (!payload.name) {
      $('formError').textContent = 'Укажите название блюда.';
      return;
    }

    if (payload.current_price !== null &&
        (!Number.isFinite(payload.current_price) ||
         payload.current_price < 0)) {
      $('formError').textContent = 'Проверьте цену.';
      return;
    }

    const btn = $('dishForm').querySelector('[type=submit]');
    btn.disabled = true;
    btn.textContent = 'Сохраняем…';

    let result;

    if (id) {
      const old = dishes.find(d => String(d.id) === String(id));

      result = await client
        .from('food_library')
        .update(payload)
        .eq('id', id)
        .select()
        .single();

      if (!result.error && old &&
          old.current_price !== payload.current_price &&
          payload.current_price !== null) {
        const h = await client.from('food_price_history').insert({
          food_id: id,
          price: payload.current_price,
          price_date: payload.price_date,
          source_note: payload.price_source
        });

        if (h.error) result.error = h.error;
      }
    } else {
      result = await client
        .from('food_library')
        .insert(payload)
        .select()
        .single();

      if (!result.error && payload.current_price !== null) {
        const h = await client.from('food_price_history').insert({
          food_id: result.data.id,
          price: payload.current_price,
          price_date: payload.price_date,
          source_note: payload.price_source
        });

        if (h.error) result.error = h.error;
      }
    }

    btn.disabled = false;
    btn.textContent = 'Сохранить блюдо';

    if (result.error) {
      $('formError').textContent = result.error.message;
      return;
    }

    dialog.close();
    showToast('Блюдо сохранено');
    await loadDishes();
  });

  async function deleteDish(id) {
    const d = dishes.find(x => String(x.id) === String(id));

    if (!d || !confirm(
      `Удалить «${d.name}» из библиотеки? История цен также будет удалена.`
    )) return;

    const { error } = await client
      .from('food_library')
      .delete()
      .eq('id', id);

    if (error) {
      showToast('Не удалось удалить: ' + error.message);
      return;
    }

    showToast('Блюдо удалено');
    await loadDishes();
  }

  async function openHistory(id) {
    const d = dishes.find(x => String(x.id) === String(id));

    $('historyTitle').textContent =
      `История: ${d?.name || 'блюдо'}`;

    $('historyList').innerHTML =
      '<p class="muted">Загружаем историю…</p>';

    $('historyDialog').showModal();

    const { data, error } = await client
      .from('food_price_history')
      .select('*')
      .eq('food_id', id)
      .order('price_date', {
        ascending: false,
        nullsFirst: false
      })
      .order('created_at', { ascending: false });

    if (error) {
      $('historyList').textContent = error.message;
      return;
    }

    if (!data.length) {
      $('historyList').innerHTML =
        '<p class="muted">История цен пока пуста.</p>';
      return;
    }

    $('historyList').innerHTML = data.map(h => `
      <div class="history-row">
        <div>
          <b>${esc(h.price)} ₽</b>
          <small>${esc(h.price_date || 'Дата не указана')}</small>
          <br>
          <small>${esc(h.source_note || 'Источник не указан')}</small>
        </div>
        <small>${new Date(h.created_at).toLocaleDateString('ru-RU')}</small>
      </div>
    `).join('');
  }

  $('closeHistory').addEventListener('click', () =>
    $('historyDialog').close()
  );

  document.querySelectorAll('.nav-item').forEach(b =>
    b.addEventListener('click', () => {
      if (b.dataset.section === 'library') {
        showSection('library');
        return;
      }

      showSection(b.dataset.section);
    })
  );

  $('backLibraryBtn').addEventListener('click', () =>
    showSection('library')
  );

  function showSection(section) {
    const library = section === 'library';

    $('librarySection').hidden = !library;
    $('placeholderSection').hidden = library;

    $('pageTitle').textContent = library
      ? 'Библиотека блюд'
      : ({
          builder: 'Конструктор меню',
          promotions: 'Акции',
          vacancies: 'Вакансии'
        }[section] || 'Раздел');

    $('comingTitle').textContent = ({
      builder: 'Конструктор меню',
      promotions: 'Акции',
      vacancies: 'Вакансии'
    }[section] || 'Раздел готовится');

    document.querySelectorAll('.nav-item').forEach(b =>
      b.classList.toggle('active', b.dataset.section === section)
    );
  }

  checkAdmin();
})();
