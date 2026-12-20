<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#38bfd2"><title>Управление — Раттатуй</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#effaff;color:#244b58;font-family:Arial,sans-serif}
header{background:linear-gradient(135deg,#35bfd0,#80e1e9);padding:20px;color:white;text-align:center}
main{max-width:900px;margin:auto;padding:14px}.card{background:white;border-radius:16px;padding:16px;margin:12px 0;box-shadow:0 2px 9px #cde9ef}
h2{color:#168da5;margin:0 0 12px}.muted{color:#648b94;font-size:13px;line-height:1.45}
label{display:block;font-weight:bold;font-size:13px;margin:10px 0 5px}
input,select,textarea{width:100%;padding:11px;border:1px solid #bddce3;border-radius:9px;font:inherit;background:#fff}
button,.btn{border:0;border-radius:10px;padding:12px 15px;background:#25b9ce;color:white;font-weight:bold;cursor:pointer;margin:5px 4px 5px 0}
button.secondary{background:#e5f6fa;color:#167e98}button.danger{background:#d94d4d}
.row{display:grid;grid-template-columns:1fr 1fr;gap:10px}.item{border:1px solid #d5e9ed;border-radius:10px;padding:12px;margin:9px 0}
.item strong{display:block;margin-bottom:8px}.item small{color:#678b94}
@media(max-width:520px){.row{grid-template-columns:1fr}}
</style></head><body>
<header><h1>Раттатуй!</h1><b>Управление меню</b></header>
<main>
<div class="card">
<h2>Важно о текущей версии</h2>
<p class="muted">Это локальная панель-прототип: изменения сохраняются в браузере этого устройства. Они пока не публикуются для всех посетителей сайта и не синхронизируются между телефонами. Для общей публикации следующим этапом подключим серверную базу данных и защищённый вход. Не вводи сюда реальные пароли.</p>
</div>
<div class="card">
<h2>Выбрать меню</h2>
<label for="day">Раздел</label><select id="day">
<option value="0">Понедельник</option><option value="1">Вторник</option><option value="2">Среда</option><option value="3">Четверг</option><option value="4">Пятница</option><option value="daily">Меню на каждый день</option>
</select>
<div id="entries"></div>
<button id="add">+ Добавить блюдо</button>
<button id="save">Сохранить изменения</button>
<button class="secondary" id="reset">Сбросить локальные изменения</button>
</div>
<div class="card">
<h2>Перенос и резервная копия</h2>
<p class="muted">Экспортируй файл после изменений. Его можно будет импортировать на другом устройстве в этой версии прототипа.</p>
<button id="export">Скачать резервную копию JSON</button>
<label for="importFile">Загрузить резервную копию</label><input id="importFile" type="file" accept=".json,application/json">
</div>
<a href="index.html" class="btn" style="display:inline-block;text-decoration:none">← Вернуться в приложение</a>
</main>
<script src="menus.js"></script>
<script>
const KEY='rattatuyMenus';
let data=(()=>{try{return JSON.parse(localStorage.getItem(KEY))||menus}catch(e){return menus}})();
const day=document.getElementById('day'), entries=document.getElementById('entries');
function rows(){return day.value==='daily'?data.daily:data.weekdays[Number(day.value)].rows}
function draw(){
 entries.innerHTML='';
 rows().forEach((r,i)=>{
  const box=document.createElement('div');box.className='item';
  const title=document.createElement('strong');title.textContent=(r.type==='cat'?'Категория: ':r.type==='sub'?'Подзаголовок: ':'Блюдо: ')+(r.name||'');
  box.appendChild(title);
  const fields=r.type?['name']:['name','weight','price'];
  fields.forEach(k=>{
   const lab=document.createElement('label');lab.textContent=k==='name'?'Название':k==='weight'?'Вес':'Цена';
   const inp=document.createElement('input');inp.value=r[k]||'';inp.dataset.index=i;inp.dataset.key=k;
   box.append(lab,inp);
  });
  const actions=document.createElement('div');
  const del=document.createElement('button');del.className='danger';del.textContent='Удалить';del.onclick=()=>{rows().splice(i,1);draw()};
  const cat=document.createElement('button');cat.className='secondary';cat.textContent='Добавить категорию перед';cat.onclick=()=>{rows().splice(i,0,{type:'cat',name:'Новая категория'});draw()};
  actions.append(del,cat);box.appendChild(actions);entries.appendChild(box);
 });
}
function readInputs(){entries.querySelectorAll('input').forEach(x=>{rows()[Number(x.dataset.index)][x.dataset.key]=x.value})}
day.onchange=draw;
document.getElementById('add').onclick=()=>{readInputs();rows().push({name:'Новое блюдо',weight:'',price:''});draw()};
document.getElementById('save').onclick=()=>{readInputs();localStorage.setItem(KEY,JSON.stringify(data));alert('Сохранено в этом браузере. Для публикации всем посетителям нужна серверная синхронизация.')};
document.getElementById('reset').onclick=()=>{if(confirm('Удалить локальные изменения и вернуть исходное меню?')){localStorage.removeItem(KEY);data=menus;draw()}};
document.getElementById('export').onclick=()=>{readInputs();const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='rattatuy-menu-backup.json';a.click();URL.revokeObjectURL(a.href)};
document.getElementById('importFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const obj=JSON.parse(await f.text());if(!obj.weekdays||!obj.daily)throw Error();data=obj;localStorage.setItem(KEY,JSON.stringify(data));draw();alert('Резервная копия загружена')}catch(err){alert('Не удалось прочитать файл меню')}};
draw();
</script></body></html>
