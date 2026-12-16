// The Chinese Multica walk: every state the landing page replays, how to reach it, and its parent
// A step is ['click', spec] | ['key', combo] | ['scroll', y] | ['type', spec, text]; spec is { n } (accessible name regex), { t } (text regex) or { css }
// The parent of a state is the state whose url + steps are this state's url + steps minus the last step
export function states(ids) {
  const ws = '/northwind';
  const I = id => `${ws}/issues/${id}`;
  const s = [];
  const add = (name, url, steps = [], opt = {}) => s.push({ name, url, steps, ...opt });
  const disp = ['click', { n: '^显示$|^显示设置$' }];
  // issues
  add('issues', `${ws}/issues`);
  const lay = { l: '列表', t: '表格', b: '看板' };
  add('issues-display-menu', `${ws}/issues`, [disp], { go: [[{ n: '^列表$' }, 'issues-list-display'], [{ n: '^表格$' }, 'issues-table-display']] });
  for (const [k, zh] of [['list', '列表'], ['table', '表格']]) {
    const other = k === 'list' ? ['table', '表格'] : ['list', '列表'];
    add(`issues-${k}-display`, `${ws}/issues`, [disp, ['click', { n: `^${zh}$` }]], { go: [[{ n: '^看板$' }, 'issues-display-menu'], [{ n: `^${other[1]}$` }, `issues-${other[0]}-display`]], restore: [['click', { n: '^看板$' }], ['key', 'Escape']] });
    add(`issues-${k}`, `${ws}/issues`, [disp, ['click', { n: `^${zh}$` }], ['key', 'Escape']], { go: [[{ n: '^显示$|^显示设置$' }, `issues-${k}-display`]], restore: [disp, ['click', { n: '^看板$' }], ['key', 'Escape']] });
  }
  const filt = ['click', { n: '^筛选$' }];
  add('issues-filter-menu', `${ws}/issues`, [filt]);
  add('issues-filter-status', `${ws}/issues`, [filt, ['click', { n: '^状态$', role: 'menuitem|button|option' }]]);
  add('issues-filtered', `${ws}/issues`, [filt, ['click', { n: '^状态$', role: 'menuitem|button|option' }], ['click', { n: '^进行中', role: 'menuitemcheckbox|menuitem|option|checkbox|button' }]], {});
  add('issues-filter-chips', `${ws}/issues`, [filt, ['click', { n: '^状态$', role: 'menuitem|button|option' }], ['click', { n: '^进行中', role: 'menuitemcheckbox|menuitem|option|checkbox|button' }], ['key', 'Escape']]);
  add('issues-view-picker', `${ws}/issues`, [['click', { n: '^全部任务$' }]]);
  add('create-issue-agent', `${ws}/issues`, [['key', 'c']], { mode: 'agent' });
  add('create-issue-manual', `${ws}/issues`, [['key', 'c'], ['click', { n: '^切换到手动$' }]], { go: [[{ n: '^切换到智能体$' }, 'create-issue-agent']], restore: [['click', { n: '^切换到智能体$' }], ['key', 'Escape']] });
  add('command-palette', `${ws}/issues`, [['key', 'Control+k']]);
  add('palette-commands', `${ws}/issues`, [['key', 'Control+k'], ['type', { css: '[role=dialog] input' }, '>']]);
  add('create-issue-manual-status', `${ws}/issues`, [['key', 'c'], ['click', { n: '^切换到手动$' }], ['click', { n: '^(待办|待规划)$' }]], { restore: [['key', 'Escape'], ['click', { n: '^切换到智能体$' }], ['key', 'Escape']] });
  add('shortcuts', `${ws}/issues`, [['key', 'Shift+?']]);
  add('sidebar-collapsed', `${ws}/issues`, [['click', { n: '^切换左侧边栏$' }]], { restore: [['click', { n: '^切换左侧边栏$' }]], wide: true });
  add('nav-drawer', `${ws}/issues`, [['click', { n: '^切换左侧边栏$' }]], { mobile: true });
  add('my-issues', `${ws}/my-issues`);
  add('views', `${ws}/views`);
  // issue detail
  add('issue', I(ids.boardBug));
  add('picker-status', I(ids.boardBug), [['key', 's']]);
  add('picker-assignee', I(ids.boardBug), [['key', 'a']]);
  add('picker-priority', I(ids.boardBug), [['key', 'p']]);
  add('picker-labels', I(ids.boardBug), [['key', 'l']]);
  for (const id of ids.issues) if (id !== ids.boardBug) add(`issue-${id}`, I(id));
  add('execution-log', I(ids.review), [['click', { n: '^打开完整日志$' }]]);
  add('execution-log-running', I(ids.running), [['click', { n: '^打开完整日志$' }]]);
  // spaces
  add('inbox', `${ws}/inbox`);
  for (const id of ids.sessions) add(`chat-${id}`, `${ws}/chat?session=${id}`);
  add('chat-new', `${ws}/chat`);
  add('agents', `${ws}/agents`);
  for (const id of ids.agents) add(`agent-${id}`, `${ws}/agents/${id}`);
  add('agent-new', `${ws}/agents/new`);
  add('squads', `${ws}/squads`);
  for (const id of ids.squads) add(`squad-${id}`, `${ws}/squads/${id}`);
  add('autopilots', `${ws}/autopilots`);
  for (const id of ids.autopilots) add(`autopilot-${id}`, `${ws}/autopilots/${id}`);
  add('projects', `${ws}/projects`);
  for (const id of ids.projects) add(`project-${id}`, `${ws}/projects/${id}`);
  add('docs', `${ws}/docs`);
  for (const id of ids.docs) add(`doc-${id}`, `${ws}/docs/${id}`);
  add('skills', `${ws}/skills`);
  for (const id of ids.skills) add(`skill-${id}`, `${ws}/skills/${id}`);
  add('runtimes', `${ws}/runtimes`);
  add('members', `${ws}/members`);
  for (const id of ids.members) add(`member-${id}`, `${ws}/members/${id}`);
  add('usage', `${ws}/usage`);
  add('apps', `${ws}/apps`);
  add('settings', `${ws}/settings`);
  for (const [k, zh] of [['appearance', '外观'], ['members', '成员'], ['labels', '标签'], ['workflows', '工作流']])
    add(`settings-${k}`, `${ws}/settings`, [['click', { n: `^${zh}$`, role: 'tab|button|link' }]]);
  for (const k of ['issues', 'agents', 'projects', 'inbox', 'autopilots', 'docs', 'chat']) add(`empty-${k}`, `/empty/${k}`);
  add('login', '/login', [], { anon: true });
  return s;
}
