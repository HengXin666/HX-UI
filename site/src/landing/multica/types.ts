// Domain model of the Multica landing page's in-memory workspace

export const STATUSES = ["backlog", "todo", "in_progress", "in_review", "blocked", "done", "cancelled"] as const;
export type StatusId = (typeof STATUSES)[number];

export const PRIORITIES = ["urgent", "high", "medium", "low", "none"] as const;
export type PriorityId = (typeof PRIORITIES)[number];

export type ActorRef = { kind: "member"; id: string } | { kind: "agent"; id: string };

export interface Member {
  id: string;
  name: string;
  initials: string;
  email: string;
  role: "所有者" | "管理员" | "成员";
}

export interface Agent {
  id: string;
  name: string;
  description: string;
  runtime: string;
  model: string;
  online: boolean;
  lastActive: string;
  runs: number;
  hue: number;
  owner: string;
  instructions: string;
}

export interface Project {
  id: string;
  name: string;
  icon: string;
  status: StatusId;
  priority: PriorityId;
  lead: ActorRef | null;
  due: string | null;
  description: string;
}

export interface Label {
  id: string;
  name: string;
  color: string;
}

export interface ChecklistItem {
  text: string;
  done: boolean;
}

export interface Issue {
  id: string;
  num: number;
  title: string;
  description: string;
  status: StatusId;
  priority: PriorityId;
  assignee: ActorRef | null;
  projectId: string | null;
  labelIds: string[];
  parentId: string | null;
  due: string | null;
  creator: ActorRef;
  createdAt: number;
  updatedAt: number;
  checklist: ChecklistItem[];
  /** position inside its status column, lower first */
  rank: number;
}

export type ActivityKind = "created" | "status" | "priority" | "assignee" | "comment";

export interface Activity {
  id: string;
  issueId: string;
  actor: ActorRef;
  kind: ActivityKind;
  text: string;
  at: number;
}

export interface InboxItem {
  id: string;
  issueId: string;
  actor: ActorRef;
  text: string;
  at: number;
  read: boolean;
  archived: boolean;
}

export interface Autopilot {
  id: string;
  name: string;
  agentId: string;
  trigger: string;
  lastRun: string;
  lastOk: boolean | null;
  nextRun: string;
  enabled: boolean;
  prompt: string;
}

export interface ChatMessage {
  from: ActorRef;
  text: string;
  at: number;
}

export interface Chat {
  id: string;
  title: string;
  agentId: string;
  messages: ChatMessage[];
}

export interface Doc {
  id: string;
  title: string;
  folder: boolean;
  body: string;
}

export interface Squad {
  id: string;
  name: string;
  description: string;
  leadAgentId: string;
  agentIds: string[];
  creatorId: string;
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  addedBy: string;
  updated: string;
}

export interface Runtime {
  id: string;
  name: string;
  detail: string;
  agents: number;
  online: boolean;
  kind: "machine" | "cloud";
}

export interface SavedView {
  id: string;
  name: string;
  icon: "check" | "user" | "bot" | "bell" | "layers";
  query: string;
}

export type Layout = "board" | "list";

export interface Workspace {
  name: string;
  prefix: string;
  me: string;
  members: Member[];
  agents: Agent[];
  projects: Project[];
  labels: Label[];
  issues: Issue[];
  activity: Activity[];
  inbox: InboxItem[];
  autopilots: Autopilot[];
  chats: Chat[];
  docs: Doc[];
  squads: Squad[];
  skills: Skill[];
  runtimes: Runtime[];
  views: SavedView[];
  pinned: string[];
}
