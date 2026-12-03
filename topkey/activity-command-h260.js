/* H260 Activity Command: read-only presentation adapter over trusted Hub snapshots.
   No seed data, localStorage, new Firebase path, or business writes. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.TopkeyActivityCommand = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const SPORTS = [
    {key:'badminton',name:'Cầu lông',icon:'🏸'},
    {key:'football',name:'Bóng đá',icon:'⚽'},
    {key:'volleyball',name:'Bóng chuyền',icon:'🏐'},
    {key:'running',name:'Chạy bộ',icon:'🏃'},
    {key:'handmade',name:'DIY / Handmade',icon:'🧶'},
    {key:'shuttle',name:'Đá cầu',icon:'🪶'},
    {key:'cooking',name:'Nấu ăn',icon:'👨‍🍳'}
  ];
  const SPORT_BY_NAME = new Map(SPORTS.map(item => [item.name.toLocaleLowerCase('vi-VN'), item]));
  const COMPLETED = new Set(['FINISHED','WALKOVER','RETIRED','DISQUALIFIED','DONE','COMPLETED']);
  const STATUS = {
    live:{label:'Đang diễn ra',icon:'●'},
    upcoming:{label:'Sắp tới',icon:'◷'},
    done:{label:'Hoàn tất',icon:'✓'},
    overdue:{label:'Trễ hạn',icon:'!'}
  };
  const validDate = value => {
    const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return false;
    const date = new Date(Date.UTC(Number(match[1]),Number(match[2])-1,Number(match[3])));
    return date.getUTCFullYear()===Number(match[1]) && date.getUTCMonth()===Number(match[2])-1 && date.getUTCDate()===Number(match[3]);
  };
  const normalizeText = value => String(value ?? '').trim().toLocaleLowerCase('vi-VN');
  const todayKey = value => {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  };
  function sportMeta(name) {
    return SPORT_BY_NAME.get(normalizeText(name)) || null;
  }
  function deriveStatus(raw, date, today) {
    const key = String(raw || '').trim().toUpperCase();
    if (['LIVE','IN_PROGRESS','IN PROGRESS'].includes(key)) return 'live';
    if (COMPLETED.has(key)) return 'done';
    return date < today ? 'overdue' : 'upcoming';
  }
  function normalizeRows(source, now) {
    const today = typeof now === 'string' && validDate(now) ? now : todayKey(now || new Date());
    const rows = Array.isArray(source?.calendarEvents) ? source.calendarEvents : [];
    const seen = new Set();
    return rows.filter(item => item && typeof item === 'object' && validDate(item.date) && !['CANCELLED','CANCELED','VOID'].includes(String(item.status||'').toUpperCase()))
      .map((item, index) => {
        const meta = sportMeta(item.sport);
        const identity = [meta?.key || normalizeText(item.sport),item.matchId || '',item.date,item.time || '',item.title || '',item.label || ''].join('|');
        if (seen.has(identity)) return null;
        seen.add(identity);
        return {
          id:identity || String(index),
          sport: String(item.sport || 'Bộ môn khác'),
          sportKey: meta?.key || 'other',
          icon: meta?.icon || (typeof item.icon === 'string' ? item.icon : '📌'),
          title: String(item.title || item.sport || 'Hoạt động'),
          label: String(item.label || ''),
          date: String(item.date),
          time: String(item.time || ''),
          status: deriveStatus(item.status,item.date,today),
          rawStatus: String(item.status || ''),
          matchId: item.matchId ? String(item.matchId) : '',
          tid: item.tid ? String(item.tid) : ''
        };
      }).filter(Boolean).sort((a,b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  }
  function filterRows(rows, filters) {
    const options = filters || {};
    const query = normalizeText(options.query);
    const sport = options.sport || 'all';
    const status = options.status || 'all';
    return (Array.isArray(rows) ? rows : []).filter(row => {
      if (sport !== 'all' && row.sportKey !== sport) return false;
      if (status !== 'all' && row.status !== status) return false;
      if (options.dateFrom && row.date < options.dateFrom) return false;
      if (options.dateTo && row.date > options.dateTo) return false;
      if (query) {
        const haystack = [row.title,row.label,row.sport,row.date,row.time,row.rawStatus].map(normalizeText).join(' ');
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }
  function statusLabel(key) {
    return STATUS[key]?.label || 'Chưa xác định';
  }
  function openHref(row) {
    const meta = SPORTS.find(item => item.key === row.sportKey);
    if (!meta) return '';
    const file = meta.key === 'badminton' ? './sports/vnext/badminton.html' : './sports/vnext/index.html';
    const params = new URLSearchParams({sport:meta.key});
    if (row.tid && /^[A-Za-z0-9_-]{1,100}$/.test(row.tid)) params.set('tid',row.tid);
    return file + '?' + params.toString();
  }
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function render(host, data, now) {
    if (!host || !host.ownerDocument) return null;
    const previous = host.querySelector('.tk-ac-command');
    if (previous) {
      const oldOverview = previous.querySelector('.tk-ac-overview');
      if (oldOverview) [...oldOverview.children].forEach(child => host.insertBefore(child,previous));
      previous.remove();
    }
    const overview = element('div','tk-ac-overview');
    overview.id='tk-ac-overview';overview.setAttribute('role','tabpanel');
    [...host.children].forEach(child => {
      if (!child.classList.contains('tk-ac-command')) overview.appendChild(child);
    });
    const shell = element('section','tk-ac-command');
    shell.setAttribute('aria-label','TopKey Activity Command');
    const heading = element('div','tk-ac-heading');
    const titleGroup = element('div','');
    titleGroup.append(element('div','tk-ac-eyebrow','TOPKEY · ACTIVITY COMMAND'),element('h3','tk-ac-title','Điều phối hoạt động & lịch thể thao'),element('p','tk-ac-description','Dữ liệu lịch và giải đấu đã lưu · Chế độ xem theo quyền tài khoản'));
    heading.appendChild(titleGroup);
    const sideNav = element('nav','tk-ac-sidebar');
    sideNav.setAttribute('role','tablist');
    sideNav.setAttribute('aria-label','Khu vực điều hành');
    const overviewTab = element('button','tk-ac-view-tab is-active','▦  Tổng quan');
    const listTab = element('button','tk-ac-view-tab','☷  Danh sách hoạt động');
    [overviewTab,listTab].forEach((button,index) => {
      button.type='button';button.setAttribute('role','tab');button.setAttribute('aria-selected',String(index===0));button.setAttribute('aria-controls',index===0?'tk-ac-overview':'tk-ac-list-view');
    });
    sideNav.append(overviewTab,listTab);

    const sportNav = element('nav','tk-ac-sport-nav');
    sportNav.setAttribute('aria-label','Lọc theo bộ môn');
    const allButton = element('button','tk-ac-sport is-active','🏅 Tất cả');
    allButton.type='button';allButton.dataset.sport='all';allButton.setAttribute('aria-pressed','true');
    sportNav.appendChild(allButton);
    SPORTS.forEach(sport => {
      const button = element('button','tk-ac-sport',sport.icon+' '+sport.name);
      button.type='button';button.dataset.sport=sport.key;button.setAttribute('aria-pressed','false');
      sportNav.appendChild(button);
    });

    const listView = element('section','tk-ac-list-view');
    listView.id='tk-ac-list-view';listView.hidden=true;listView.setAttribute('role','tabpanel');
    const listHead = element('div','tk-ac-list-head');
    const listTitle = element('div','');listTitle.append(element('h4','tk-ac-list-title','Danh sách hoạt động'),element('p','tk-ac-list-help','Lọc lịch trận và hoạt động theo dữ liệu thực tế của từng môn.'));
    const count = element('span','tk-ac-count','0 hoạt động');listHead.append(listTitle,count);
    const filters = element('div','tk-ac-filters');
    const searchLabel = element('label','tk-ac-search-label','Tìm hoạt động');
    const search = element('input','tk-ac-search');search.type='search';search.placeholder='Tên giải, trận đấu, ngày…';search.setAttribute('aria-label','Tìm hoạt động');
    searchLabel.appendChild(search);
    const timeLabelNode = element('label','tk-ac-time-label','Thời gian');
    const timeSelect = element('select','tk-ac-time-filter');timeSelect.setAttribute('aria-label','Lọc thời gian');
    [['all','Tất cả thời gian'],['today','Hôm nay'],['next7','7 ngày tới'],['past','Đã qua']].forEach(([value,label])=>{const option=element('option','',label);option.value=value;timeSelect.appendChild(option)});
    timeLabelNode.appendChild(timeSelect);
    const statusLabelNode = element('label','tk-ac-status-label','Trạng thái');
    const statusSelect = element('select','tk-ac-status-filter');statusSelect.setAttribute('aria-label','Lọc trạng thái');
    [['all','Tất cả trạng thái'],['live','Đang diễn ra'],['upcoming','Sắp tới'],['done','Hoàn tất'],['overdue','Trễ hạn']].forEach(([value,label])=>{const option=element('option','',label);option.value=value;statusSelect.appendChild(option)});
    statusLabelNode.appendChild(statusSelect);
    const sortLabelNode = element('label','tk-ac-sort-label','Sắp xếp');
    const sortSelect = element('select','tk-ac-sort-filter');sortSelect.setAttribute('aria-label','Sắp xếp hoạt động');
    [['oldest','Ngày gần trước'],['newest','Ngày mới trước']].forEach(([value,label])=>{const option=element('option','',label);option.value=value;sortSelect.appendChild(option)});
    sortLabelNode.appendChild(sortSelect);
    const clear = element('button','tk-ac-clear','Xóa bộ lọc');clear.type='button';
    filters.append(searchLabel,timeLabelNode,statusLabelNode,sortLabelNode,clear);
    const list = element('div','tk-ac-rows');list.setAttribute('aria-live','polite');
    const pagination = element('div','tk-ac-pagination');
    listView.append(listHead,filters,list,pagination);

    const layout = element('div','tk-ac-layout');
    const mainPanel = element('div','tk-ac-main');
    mainPanel.append(overview,listView);
    layout.append(sideNav,mainPanel);
    const footer = element('p','tk-ac-footnote','Chỉ đọc từ snapshot lịch đã lưu. Tạo/sửa dữ liệu vẫn thực hiện trong phân hệ giải tương ứng.');
    shell.append(heading,sportNav,layout,footer);
    host.appendChild(shell);

    let selectedSport='all',currentPage=0;
    const pageSize=25;
    const normalized = normalizeRows(data,now);
    const currentDay = typeof now==='string'&&validDate(now) ? now : (todayKey(now||new Date())||todayKey(new Date()));
    function addDays(day,amount){const [year,month,date]=day.split('-').map(Number);return new Date(Date.UTC(year,month-1,date+amount)).toISOString().slice(0,10)}
    function renderRows() {
      const range = timeSelect.value==='today' ? {dateFrom:currentDay,dateTo:currentDay}
        : timeSelect.value==='next7' ? {dateFrom:currentDay,dateTo:addDays(currentDay,6)}
        : timeSelect.value==='past' ? {dateTo:addDays(currentDay,-1)} : {};
      const visible = filterRows(normalized,{sport:selectedSport,status:statusSelect.value,query:search.value,...range})
        .sort((a,b)=>sortSelect.value==='newest' ? (b.date.localeCompare(a.date)||b.time.localeCompare(a.time)) : (a.date.localeCompare(b.date)||a.time.localeCompare(b.time)));
      const pageCount=Math.max(1,Math.ceil(visible.length/pageSize));
      currentPage=Math.min(currentPage,pageCount-1);
      count.textContent=visible.length+' hoạt động';
      list.replaceChildren();pagination.replaceChildren();
      if (!visible.length) {
        const empty=element('div','tk-ac-empty','Không tìm thấy hoạt động phù hợp. Hãy đổi từ khóa hoặc xóa bộ lọc.');
        list.appendChild(empty);return;
      }
      visible.slice(currentPage*pageSize,(currentPage+1)*pageSize).forEach(row => {
        const card=element('article','tk-ac-row');
        const date=element('div','tk-ac-date');
        const dateObj=new Date(row.date+'T12:00:00');
        date.append(element('strong','',String(dateObj.getDate()).padStart(2,'0')),element('span','',new Intl.DateTimeFormat('vi-VN',{month:'short'}).format(dateObj)));
        const content=element('div','tk-ac-row-content');
        content.append(element('div','tk-ac-row-sport',row.icon+' '+row.sport),element('h5','tk-ac-row-title',row.title));
        if(row.label)content.appendChild(element('p','tk-ac-row-detail',row.label));
        const meta=element('div','tk-ac-row-meta',new Intl.DateTimeFormat('vi-VN',{weekday:'short',day:'2-digit',month:'2-digit',year:'numeric'}).format(dateObj)+(row.time?' · '+row.time:''));
        content.appendChild(meta);
        const actions=element('div','tk-ac-row-actions');
        const badge=element('span','tk-ac-status tk-ac-status-'+row.status,STATUS[row.status].icon+' '+statusLabel(row.status));
        actions.appendChild(badge);
        const href=openHref(row);
        if(href){const link=element('a','tk-ac-open','Mở phân hệ →');link.href=href;actions.appendChild(link)}
        card.append(date,content,actions);list.appendChild(card);
      });
      if(visible.length>pageSize){
        const previous=element('button','tk-ac-page-button','← Trước');
        const next=element('button','tk-ac-page-button','Tiếp →');
        previous.type='button';next.type='button';
        previous.disabled=currentPage===0;next.disabled=currentPage>=pageCount-1;
        const pageLabel=element('span','tk-ac-page-label','Trang '+(currentPage+1)+' / '+pageCount);
        previous.addEventListener('click',()=>{currentPage=Math.max(0,currentPage-1);renderRows()});
        next.addEventListener('click',()=>{currentPage=Math.min(pageCount-1,currentPage+1);renderRows()});
        pagination.append(previous,pageLabel,next);
      }
    }
    function chooseSport(key) {
      selectedSport=key;currentPage=0;
      sportNav.querySelectorAll('button').forEach(button=>{
        const active=button.dataset.sport===key;
        button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));
      });
      renderRows();
    }
    sportNav.addEventListener('click',event=>{const button=event.target.closest('button[data-sport]');if(button)chooseSport(button.dataset.sport)});
    search.addEventListener('input',()=>{currentPage=0;renderRows()});
    timeSelect.addEventListener('change',()=>{currentPage=0;renderRows()});
    statusSelect.addEventListener('change',()=>{currentPage=0;renderRows()});
    sortSelect.addEventListener('change',()=>{currentPage=0;renderRows()});
    clear.addEventListener('click',()=>{search.value='';timeSelect.value='all';statusSelect.value='all';sortSelect.value='oldest';currentPage=0;chooseSport('all')});
    function showView(view) {
      const isList=view==='list';
      overview.hidden=isList;listView.hidden=!isList;
      overviewTab.classList.toggle('is-active',!isList);listTab.classList.toggle('is-active',isList);
      overviewTab.setAttribute('aria-selected',String(!isList));listTab.setAttribute('aria-selected',String(isList));
      if(isList)renderRows();
    }
    overviewTab.addEventListener('click',()=>showView('overview'));
    listTab.addEventListener('click',()=>showView('list'));
    renderRows();
    return shell;
  }

  return {SPORTS,normalizeRows,filterRows,statusLabel,openHref,render};
});
