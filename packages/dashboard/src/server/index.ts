// The API response types (also published at the `./client` entry) for host reuse.
export type * from '../client/types.js';
// Console access: the `authorize` contract (same names and shapes in every Aviary console).
export {
  anyAuthorize,
  authorizeByToken,
  CONSOLE_AUTHORIZE_DECIDE,
  CONSOLE_AUTHORIZE_MISSING_WARNING,
  CONSOLE_GATE,
  CONSOLE_PAGE_METADATA,
  ConsoleAccessDenied,
  type ConsoleAuthorize,
  ConsoleAuthorizeFilter,
  ConsoleAuthorizeGuard,
  type ConsoleAuthorizeResult,
  type ConsoleAuthorizer,
  type ConsoleAuthorizerClass,
  type ConsoleDecide,
  type ConsoleDecision,
  type ConsoleGate,
  ConsolePage,
  type ConsolePolicyCheck,
  normalizeConsoleResult,
  resolveConsoleAuthorize,
  UseConsoleAuthorize,
} from './console-authorize.js';
// The console shell's sidebar footer: who is signed in, and how to sign out.
export * from './console-shell.js';
export {
  AVIARY_CONSOLES_SLOT,
  type AviaryConsoleDecision,
  type AviaryConsoleEntry,
  type AviaryConsoleIcon,
  type AviaryConsoleRegistry,
  type AviaryConsoleSearchGroup,
  type AviaryConsoleSearchHit,
  type AviaryConsoleSearchResult,
  CONSOLE_PROBE_TIMEOUT_MS,
  CONSOLE_SEARCH_LIMIT,
  CONSOLE_SEARCH_TIMEOUT_MS,
  listVisibleConsoles,
  MEDIA_CONSOLE_ID,
  MediaConsoleRegistration,
  MediaConsolesController,
  registerAviaryConsole,
  searchConsoles,
  type VisibleConsole,
  type VisibleConsoles,
  withAviaryProbe,
} from './console-switcher.js';
// Developer tools over MCP (the agent's dev endpoint) and the console switcher.
export {
  DEV_TOOLS_SLOT,
  type DevToolCall,
  type DevToolInputProperty,
  type DevToolInputSchema,
  type DevToolsDecision,
  MAX_DELETE_KEYS,
  type MediaDevTool,
  MediaDevToolsRegistration,
  mediaDevTools,
} from './dev-tools.js';
// Federated console: one console showing the media of several apps (see `federation`).
export {
  currentFederatedApp,
  FEDERATED_APP_HEADER,
  FEDERATED_APP_PARAM,
  type FederatedMediaApp,
  MEDIA_DASHBOARD_FEDERATION,
  MediaConsoleAppInterceptor,
  type MediaConsoleFederation,
  type MediaFederationDescription,
} from './federation.js';
export type { ConsoleTenancyScope } from './media-console.service.js';
export { MediaConsoleService } from './media-console.service.js';
export { MediaConsoleActionsController } from './media-console-actions.controller.js';
export {
  MediaConsoleApiModule,
  type MediaConsoleApiModuleOptions,
} from './media-console-api.module.js';
export { MediaConsoleReadController } from './media-console-read.controller.js';
export {
  type MediaDashboardAsyncOptions,
  MediaDashboardModule,
  type MediaDashboardOptions,
} from './media-dashboard.module.js';
export type { MediaShellOptions } from './media-dashboard-ui.controller.js';
// The controllers, for a host that mounts the console itself (`routes: false`) by extending them.
export { MediaDashboardUiController } from './media-dashboard-ui.controller.js';
export type {
  ObjectInsight,
  ObjectInsightContext,
  ObjectInsightFact,
  ObjectInsightLink,
  ObjectInsightProvider,
  ObjectInsightsResponse,
} from './object-insights.js';
export type { ObjectUrlConfig, ObjectUrlStrategy } from './object-urls.js';
export {
  MEDIA_MULTIPART,
  MEDIA_STORE,
  MEDIA_TENANCY,
  MEDIA_UPLOAD_SESSIONS,
} from './tokens.js';
