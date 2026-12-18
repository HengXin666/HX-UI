/**
 * Blueprint logic layer (no React). The renderer and docs import from here.
 */
export * from "./types";
export { defineTypes, defineNode, BASE_TYPES } from "./define";
export type { TypeDecl, BaseTypes, PinTypes, PinDecl, ParamDecl, NodeDecl, InputsOf, OutputsOf, ParamsOf, TsOf } from "./define";
export { createRegistry, BUILTIN_NODES, SUBGRAPH_NODE, TUNNEL_IN, TUNNEL_OUT, REROUTE, VAR_GET, VAR_SET, containerType, parseContainer } from "./registry";
export type { Registry, ContainerKind } from "./registry";
export { createIdGen, allIds, slugId } from "./ids";
export type { IdGen } from "./ids";
export { getPorts, findPin, findVariable, edgeKind, defaultMulti, subgraphPins, paramVariables, formatPinRef, parsePinRef, samePin } from "./ports";
export type { Direction, ResolvedPin, NodePorts } from "./ports";
export { NODE_METRICS, nodeSize, nodeBox, boundsOf, boxContains, boxesOverlap } from "./size";
export type { Box } from "./size";
export { canConnect, connect, nodesAcceptingPin } from "./connect";
export type { ConnectResult, ConnectFailReason, ConnectOutcome, ConnectableGraph, PinMatch } from "./connect";
export { validateGraph, findCycles, topoSort, upstreamOf } from "./validate";
export type { ValidateOptions } from "./validate";
export { collapse, expand, subgraphAsGraph, writeSubgraph, subgraphRefCount, subgraphPath, resolveNodePath, callStackOf } from "./subgraph";
export type { CollapseResult, StackFrame } from "./subgraph";
export { signatureOf, callSites, brokenCallSites, createSubgraph, duplicateSubgraph, removeSubgraph, setSignature, setPure, freshPinId } from "./functions";
export type { Signature, CallSite, CreateSubgraphOptions } from "./functions";
export { defineLibrary, importLibrary, libraryFromGraph, libraryItemId, libraryToJSON, libraryFromJSON, libraryToText, libraryFromText } from "./library";
export type { BlueprintLibrary, LibraryJSON, LibraryFromGraphResult } from "./library";
export { compileExpr } from "./expr";
export type { CompiledExpr } from "./expr";
export { addComment, updateComment, removeComments, moveComment, nodesInComment, commentRelation, boxAround, COMMENT_MIN, COMMENT_TITLE_H } from "./comment";
export { copySelection, pasteClip, duplicateSelection, deleteSelection } from "./clipboard";
export type { Selection, PasteResult } from "./clipboard";
export { applyOps, mergeInner } from "./ops";
export type { GraphOp, OpError, ApplyResult, ApplyOptions, XY, PinInput } from "./ops";
export { createHistory } from "./history";
export type { History, StepOptions } from "./history";
export { autoLayout, applyLayout, alignNodes, distributeNodes, countOverlaps, countCrossings, findBackEdges } from "./layout";
export type { Positions, LayoutOptions, AlignMode } from "./layout";
export { laneLayout } from "./lanes";
export type { LaneOptions, LaneFrame, LaneLayoutResult } from "./lanes";
export { graphAdjacency, traceLineage } from "./lineage";
export type { Adjacency, Lineage, LineageRole, TraceDirection } from "./lineage";
export { evaluateGraph, findEntries } from "./evaluate";
export type { EvalOptions, EvalResult, StepEvent, StepTarget } from "./evaluate";
// The debug session is its own module (import "@/blueprint/debug") so editors that never debug do not ship it.
export type {
  DebugState, DebugStatus, DebugEvent, DebugOptions, BreakpointSpec, PauseReason,
  DebugBackend, DebugBackendContext, DebugController,
} from "./debug";
export { createDebugState } from "./debug-state";
export { toJSON, fromJSON, stripVersion, graphSchema, FORMAT_VERSION } from "./serialize";
export type { GraphJSON, ParseResult, FromJSONOptions } from "./serialize";
export { toText, fromText } from "./text";
export { describeGraph, describeRegistry } from "./describe";
// Agent tools (buildGraph, createBlueprintTools, ...) live in ./agent/index.ts to keep the editor bundle small.
export { demoTypes, demoNodes, demoRegistry, demoGraph, demoLibrary } from "./demo";
