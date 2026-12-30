<script>
  /**
   * @template [N=any]
   * @template [L=any]
   */

  /**
   * @typedef {{ id: string; kind: "in" | "out"; side: "top" | "right" | "bottom" | "left"; label?: string }} EditorPort A place on a node where links start or end. Its label is the name of the links that start there without one.
   * @typedef {{ id: string; label: string; row: any }} EditorNode
   * @typedef {{ nodes?: ReadonlyArray<any>; links?: ReadonlyArray<any> }} EditorRows
   */

  /**
   * @event {{ source: string | number; target: string | number; sourcePort?: string; targetPort?: string }} connect Fires before a link is added. Call `preventDefault()` to refuse it.
   * @event {{ nodes: any[]; links: any[] }} remove Fires before rows are removed. Call `preventDefault()` to keep them.
   * @event {{ type: "move" | "arrange" | "connect" | "add" | "remove" | "undo" | "redo"; nodes: ReadonlyArray<any>; links: ReadonlyArray<any> }} change Fires after each edit with the new rows, such as to save them.
   * @event {{ nodes: any[]; links: any[] }} select Fires with the selected rows when the selection changes.
   * @event {{ k: number; tx: number; ty: number }} transform Fires when the view moves or zooms.
   */

  /**
   * @slot {{ node: EditorNode; selected: boolean }} node - What a node shows, in place of its name. The whole node takes the press, so it can't have controls.
   * @slot {{}} actions - Controls at the end of the title row, before those of the editor.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `nodes`, such as a button that adds the first one.
   */

  /** @restProps {figure} */

  /**
   * Specify the nodes. Bind them to get the edits. The rows are never changed
   * in place.
   * @type {ReadonlyArray<N>}
   */
  export let nodes = [];

  /**
   * Specify the links between them, and bind them too. Rows with the same
   * ends are one link.
   * @type {ReadonlyArray<L>}
   */
  export let links = [];

  /**
   * Specify how to read the id of a node: a property name or a function.
   * @type {(keyof N & string) | ((row: N, index: number) => string | number)}
   */
  export let id;

  /**
   * Specify how to read the name of a node, which defaults to its id.
   * @type {(keyof N & string) | ((row: N, index: number) => string | number) | undefined}
   */
  export let label = undefined;

  /**
   * Specify the property that has the left edge of a node, in pixels. Nodes
   * without a place are arranged by their links.
   */
  export let x = "x";

  /** Specify the property that has the top edge of a node, in pixels */
  export let y = "y";

  /**
   * Specify the ports of a node. By default links end at its left side and
   * start at its right side, or go from top to bottom with `vertical`.
   * @type {((row: N, index: number) => ReadonlyArray<EditorPort>) | undefined}
   */
  export let ports = undefined;

  /**
   * Specify the property that has the id of the node a link starts at.
   * @type {keyof L & string}
   */
  export let source;

  /**
   * Specify the property that has the id of the node a link leads to.
   * @type {keyof L & string}
   */
  export let target;

  /** Specify the property that has the port a link starts at. Used with `ports`. */
  export let sourcePort = "sourcePort";

  /** Specify the property that has the port a link ends at. Used with `ports`. */
  export let targetPort = "targetPort";

  /**
   * Specify how to read the id of a link, for `selected`. It defaults to its
   * ends, as in `"a->b"`.
   * @type {(keyof L & string) | ((row: L, index: number) => string | number | null | undefined) | undefined}
   */
  export let linkId = undefined;

  /**
   * Specify how to read the name of a link, such as the answer that takes it.
   * A link without one has the `label` of the port it starts at.
   * @type {(keyof L & string) | ((row: L, index: number) => string | number | null | undefined) | undefined}
   */
  export let linkLabel = undefined;

  /** Specify the title, shown above the editor and used as its accessible name */
  export let title = "";

  /** Specify the subtitle */
  export let subtitle = "";

  /** Set to `true` to go from top to bottom, and not to the right */
  export let vertical = false;

  /** Specify the height in pixels. What doesn't fit is out of view. */
  export let height = 480;

  /** Specify the width of a node, in pixels */
  export let nodeWidth = 160;

  /** Specify the height of a node, in pixels */
  export let nodeHeight = 48;

  /** Specify the grid that nodes snap to, in pixels, or `0` for none */
  export let snap = 8;

  /** Set to `true` to show the graph without a way to change it */
  export let readonly = false;

  /**
   * Specify the ids of the selected nodes and links.
   * @type {{ nodes: ReadonlyArray<string>; links: ReadonlyArray<string> }}
   */
  export let selected = { nodes: [], links: [] };

  /**
   * Specify the view: a scale, and where the origin of the graph is on the
   * stage in pixels. `null` shows all of it, or its start where all of it
   * would be too small to read.
   * @type {{ k: number; tx: number; ty: number } | null}
   */
  export let transform = null;

  /**
   * Set to `false` to hide the buttons, or pass your own labels for them.
   * @type {boolean | { undo?: string; redo?: string; remove?: string; arrange?: string; zoomIn?: string; zoomOut?: string; fit?: string }}
   */
  export let controls = true;

  /**
   * Set to `false` to hide the map in the corner, which shows when a part of
   * the graph is out of view.
   */
  export let minimap = true;

  /**
   * Override the words for a screen reader.
   * @type {Partial<import("./editor-words.js").EditorWords>}
   */
  export let words = {};

  /** Set to `true` to show a skeleton while the data is on its way */
  export let loading = false;

  /** Set to `true` to show the error state instead of the graph */
  export let error = false;

  /** Specify the text shown in the error state */
  export let errorText = "Could not load this graph";

  /** Specify the text shown without `nodes` */
  export let emptyText = "No data";

  /**
   * Obtain a reference to the figure element.
   * @bindable readonly
   * @type {null | HTMLElement}
   */
  export let ref = null;

  import { createEventDispatcher, tick } from "svelte";
  import Button from "../../Button/Button.svelte";
  import { createStatusAnnouncer } from "../../ListBox/menu-status.js";
  import BuiltinFitToScreen from "../../icons/FitToScreen.svelte";
  import BuiltinFlow from "../../icons/Flow.svelte";
  import BuiltinRedo from "../../icons/Redo.svelte";
  import BuiltinTrashCan from "../../icons/TrashCan.svelte";
  import BuiltinUndo from "../../icons/Undo.svelte";
  import BuiltinZoomIn from "../../icons/ZoomIn.svelte";
  import BuiltinZoomOut from "../../icons/ZoomOut.svelte";
  import { getIconContext } from "../../utils/icon-context.js";
  import { useId } from "../../utils/id-scope.js";
  import { pointerDrag } from "../../utils/pointer-drag.js";
  import ChartFrame from "../Chart/ChartFrame.svelte";
  import { labelWidth } from "../Chart/label-layout.js";
  import StageMap from "../GraphCanvas/StageMap.svelte";
  import { headOf, lineOf } from "../GraphCanvas/graph-geometry.js";
  import { toAccessor } from "../utils/accessor.js";
  import {
    centerOn,
    keepPart,
    READABLE,
    reveal,
    scrollBy,
    showAll,
    showStart,
    stagePointer,
    zoomBy,
  } from "../utils/stage-view.js";
  import {
    areaOf,
    arrange,
    boundsOf,
    boxAt,
    dotsAt,
    findPlace,
    goByKey,
    isIn,
    isOver,
    lineAt,
    portAt,
    snapTo,
    sortBoxes,
  } from "./editor-geometry.js";
  import { EDITOR_WORDS } from "./editor-words.js";
  import { applyEdit, joinMoves } from "./edits.js";
  import { nameArea, placeNames } from "./link-names.js";
  import { portPoint, routeLinks } from "./route-links.js";

  const dispatch = createEventDispatcher();
  const {
    FitToScreen = BuiltinFitToScreen,
    Flow = BuiltinFlow,
    Redo = BuiltinRedo,
    TrashCan = BuiltinTrashCan,
    Undo = BuiltinUndo,
    ZoomIn = BuiltinZoomIn,
    ZoomOut = BuiltinZoomOut,
  } = getIconContext();
  const uid = useId("ccs-viz-editor");
  const announce = createStatusAnnouncer((message) => {
    announcement = message;
  });
  /** Around the graph, and around a node that a key brings into view. */
  const PAD = 24;
  /** What stays on the stage of a graph that is dragged off it. */
  const PART = 48;
  const ZOOM = 1.25;
  /** The least width of a stage that has a map. */
  const LEAST_MAP = 480;
  /** A press that moves less than this is a click. */
  const DRAG = 4;
  const DOTS = 16;
  const MOST_EDITS = 200;
  /** The widest name that nodes make room for when they are arranged. */
  const MOST_NAME = 120;

  let measured = 0;
  /** What a fullscreen editor leaves for the stage, or 0. */
  let room = 0;
  let isWhole = false;
  /** @type {HTMLDivElement | null} */
  let stage = null;
  /** @type {import("../Chart/context.js").ChartTip | null} */
  let tip = null;
  let announcement = "";

  /** What the keys are at. @type {import("./editor-geometry.js").Spot | null} */
  let active = null;
  /** What the pointer is over. @type {import("./editor-geometry.js").Spot | null} */
  let pointed = null;
  /** Whether the last input was a key, which gives `active` a ring. */
  let isByKey = false;
  let hasDragged = false;

  /** Nodes on their way. @type {{ ids: string[]; lead: import("./route-links.js").Point; from: import("./route-links.js").Point; to: import("./route-links.js").Point } | null} */
  let drag = null;
  /** @type {{ from: import("./route-links.js").Point; to: import("./route-links.js").Point } | null} */
  let sweep = null;
  /** A link on its way. @type {{ box: import("./editor-geometry.js").NodeBox; port: string; at: import("./route-links.js").Point; over: { id: string; port: string } | null } | null} */
  let draft = null;

  /** @type {import("./edits.js").Edit<N, L>[]} */
  let done = [];
  /** @type {import("./edits.js").Edit<N, L>[]} */
  let undone = [];
  /** @type {ReadonlySet<string>} */
  let known = new Set();

  $: read = {
    id: toAccessor(id),
    label: label === undefined ? undefined : toAccessor(label),
    linkId: linkId === undefined ? undefined : toAccessor(linkId),
    linkLabel: linkLabel === undefined ? undefined : toAccessor(linkLabel),
  };
  /** @type {import("./edits.js").ReadRows<N, L> & import("./editor-geometry.js").ReadPlaces<N, L>} */
  $: rowsBy = {
    ends: (row) => {
      const own = /** @type {Record<string, any>} */ (row);
      return {
        source: String(own[source]),
        target: String(own[target]),
        sourcePort: ports ? portName(own[sourcePort]) : undefined,
        targetPort: ports ? portName(own[targetPort]) : undefined,
      };
    },
    place: (row) => {
      const own = /** @type {Record<string, any>} */ (row);
      const [left, top] = [own[x] ?? Number.NaN, own[y] ?? Number.NaN];
      return Number.isFinite(+left) && Number.isFinite(+top)
        ? { x: Number(left), y: Number(top) }
        : null;
    },
    node: (row, i) => String(read.id(row, i)),
    link: (row, i) => {
      const own = read.linkId?.(row, i);
      return own === null || own === undefined
        ? nameEnds(rowsBy.ends(row))
        : String(own);
    },
    x,
    y,
  };
  $: forget(nodes, rowsBy);

  $: arranged = nodes.some((row) => rowsBy.place(row) === null)
    ? arrange(nodes.map(rowsBy.node), links.map(rowsBy.ends), arranging)
    : null;
  $: shift = drag
    ? {
        ids: new Set(drag.ids),
        x: snapTo(drag.lead.x + drag.to.x - drag.from.x, snap) - drag.lead.x,
        y: snapTo(drag.lead.y + drag.to.y - drag.from.y, snap) - drag.lead.y,
      }
    : null;
  $: portsOf = ports ?? (() => (vertical ? DOWN : RIGHT));
  $: boxes = sortBoxes(
    readBoxes(
      nodes,
      { ...rowsBy, id: read.id, label: read.label, ports: portsOf },
      { width: nodeWidth, height: nodeHeight },
      arranged,
      shift,
    ),
    vertical,
  );
  $: byId = new Map(boxes.map((box) => [box.id, box]));
  $: linkNames = nameLinks(links, rowsBy, read.linkLabel, nodes, portsOf);
  $: wires = readWires(links, rowsBy, linkNames, byId);
  $: routes = routeLinks(boxes, wires);
  $: spots = placeNames(
    routes,
    wires.map((wire) => wire.name),
    boxes,
  );
  $: lines = wires.map((wire, i) => ({
    ...wire,
    points: routes[i],
    spot: spots[i],
  }));
  $: arranging = {
    isVertical: vertical,
    nodeWidth,
    nodeHeight,
    snap,
    nameWidth: Math.max(
      0,
      ...linkNames.map((name) =>
        name === "" ? 0 : Math.min(MOST_NAME, labelWidth(name)),
      ),
    ),
  };

  $: selectedNodes = new Set(selected.nodes.map(String));
  $: selectedLinks = new Set(selected.links.map(String));
  $: selectedLines = lines.filter((line) => selectedLinks.has(line.id));
  $: hasSelection =
    selectedLines.length > 0 || boxes.some((box) => selectedNodes.has(box.id));
  $: focused = isByKey ? active : null;
  $: focusedLine =
    focused?.kind === "link"
      ? lines.find((line) => line.id === focused.id)
      : undefined;

  $: size = {
    width: Math.max(1, (measured || 640) - 2),
    height: Math.max(1, (room || height) - 2),
  };
  $: box = boundsOf(
    [...boxes, ...spots.flatMap((spot) => (spot ? nameArea(spot) : []))],
    routes,
    PAD,
  );
  $: whole = showAll(box, size);
  $: shown = transform
    ? keepPart(transform, box, size, PART)
    : whole.k >= READABLE || isWhole
      ? whole
      : showStart(firstOf(boxes, vertical), box, size, {
          isVertical: vertical,
          around: PAD,
        });
  $: stageBox = {
    x: -shown.tx / shown.k,
    y: -shown.ty / shown.k,
    width: size.width / shown.k,
    height: size.height / shown.k,
  };
  $: isCut = boxes.some(
    (each) =>
      each.x < stageBox.x ||
      each.y < stageBox.y ||
      each.x + each.width > stageBox.x + stageBox.width ||
      each.y + each.height > stageBox.y + stageBox.height,
  );
  $: dots = dotsAt(DOTS, shown.k);

  $: outPorts = readonly ? [] : listPorts(boxes, "out");
  // Where a link can end shows while one is drawn.
  $: inPorts = draft ? listFree(draft, boxes, wires) : [];
  $: draftLine = draft && drawDraft(draft, boxes, byId);

  $: text = { ...EDITOR_WORDS, ...words };
  $: labels = {
    undo: "Undo",
    redo: "Redo",
    remove: "Delete",
    arrange: "Arrange",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    fit: "Fit to view",
    ...(typeof controls === "object" && controls),
  };
  $: activeId = active && optionId(active, boxes, lines);

  /** @type {ReadonlyArray<EditorPort>} */
  const RIGHT = [
    { id: "in", kind: "in", side: "left" },
    { id: "out", kind: "out", side: "right" },
  ];
  /** @type {ReadonlyArray<EditorPort>} */
  const DOWN = [
    { id: "in", kind: "in", side: "top" },
    { id: "out", kind: "out", side: "bottom" },
  ];

  /** @param {unknown} name */
  function portName(name) {
    return name === null || name === undefined ? undefined : String(name);
  }

  /** @param {{ source: string; target: string; sourcePort?: string; targetPort?: string }} ends */
  function nameEnds(ends) {
    /** @type {(node: string, port: string | undefined) => string} */
    const name = (node, port) => (port ? `${node}:${port}` : node);
    return `${name(ends.source, ends.sourcePort)}->${name(ends.target, ends.targetPort)}`;
  }

  /**
   * @param {ReadonlyArray<N>} rows
   * @param {Pick<typeof rowsBy, "node" | "place"> & { id: typeof read.id; label: typeof read.label; ports: (row: N, index: number) => ReadonlyArray<EditorPort> }} by
   * @param {import("../utils/stage-view.js").Size} own
   * @param {ReadonlyMap<string, import("./route-links.js").Point> | null} places
   * @param {{ ids: ReadonlySet<string>; x: number; y: number } | null} moved
   * @returns {import("./editor-geometry.js").NodeBox[]}
   */
  function readBoxes(rows, by, own, places, moved) {
    /** @type {Map<string, import("./editor-geometry.js").NodeBox>} */
    const all = new Map();
    rows.forEach((row, i) => {
      const name = by.node(row, i);
      if (all.has(name)) return;
      const place = by.place(row) ?? places?.get(name) ?? { x: 0, y: 0 };
      const off = moved?.ids.has(name) ? moved : { x: 0, y: 0 };
      all.set(name, {
        id: name,
        key: by.id(row, i),
        label: String(by.label?.(row, i) ?? name),
        x: place.x + off.x,
        y: place.y + off.y,
        ...own,
        ports: by.ports(row, i),
        row,
      });
    });
    return [...all.values()];
  }

  /**
   * @param {ReadonlyArray<L>} rows
   * @param {typeof rowsBy} by
   * @param {typeof read.linkLabel} own
   * @param {ReadonlyArray<N>} nodeRows
   * @param {(row: N, index: number) => ReadonlyArray<EditorPort>} portsBy
   */
  function nameLinks(rows, by, own, nodeRows, portsBy) {
    const outs = new Map(
      nodeRows.map((row, i) => [
        by.node(row, i),
        portsBy(row, i).filter(({ kind }) => kind === "out"),
      ]),
    );
    return rows.map((row, i) => {
      const ends = by.ends(row);
      const all = outs.get(ends.source) ?? [];
      const port = all.find((each) => each.id === ends.sourcePort) ?? all[0];
      const name = String(own?.(row, i) ?? "");
      return name || (port?.label ?? "");
    });
  }

  /**
   * @param {ReadonlyArray<L>} rows
   * @param {typeof rowsBy} by
   * @param {ReadonlyArray<string>} names
   * @param {ReadonlyMap<string, import("./editor-geometry.js").NodeBox>} all
   */
  function readWires(rows, by, names, all) {
    /** @type {Set<string>} */
    const seen = new Set();
    return rows.flatMap((row, i) => {
      const ends = by.ends(row);
      const [from, to] = [all.get(ends.source), all.get(ends.target)];
      const own = by.link(row, i);
      if (!from || !to || seen.has(own)) return [];
      seen.add(own);
      return [
        {
          ...ends,
          id: own,
          row,
          name: names[i],
          from: portPoint(from, ends.sourcePort, "out"),
          to: portPoint(to, ends.targetPort, "in"),
        },
      ];
    });
  }

  /**
   * @param {ReadonlyArray<import("./editor-geometry.js").NodeBox>} all
   * @param {"in" | "out"} kind
   */
  function listPorts(all, kind) {
    return all.flatMap((own) =>
      own.ports
        .filter((port) => port.kind === kind)
        .map((port) => ({
          key: JSON.stringify([own.id, port.id]),
          box: own,
          port,
          end: portPoint(own, port.id, kind),
        })),
    );
  }

  /**
   * Where a link can end: at another node, and not where one is already.
   * @param {NonNullable<typeof draft>} own
   * @param {ReadonlyArray<import("./editor-geometry.js").NodeBox>} all
   * @param {typeof wires} there
   */
  function listFree({ box: from, port: start }, all, there) {
    const taken = there.filter(
      (wire) =>
        wire.source === from.id &&
        firstPort(from, wire.sourcePort, "out") === start,
    );
    return listPorts(all, "in").filter(
      ({ box: to, port }) =>
        to.id !== from.id &&
        !taken.some(
          (wire) =>
            wire.target === to.id &&
            firstPort(to, wire.targetPort, "in") === port.id,
        ),
    );
  }

  /**
   * The port a link without the name of one is at.
   * @param {import("./editor-geometry.js").NodeBox | undefined} own
   * @param {string | undefined} name
   * @param {"in" | "out"} kind
   */
  function firstPort(own, name, kind) {
    return name ?? own?.ports.find((port) => port.kind === kind)?.id;
  }

  /**
   * @param {NonNullable<typeof draft>} from
   * @param {ReadonlyArray<import("./editor-geometry.js").NodeBox>} all
   * @param {ReadonlyMap<string, import("./editor-geometry.js").NodeBox>} each
   */
  function drawDraft({ box: own, port, at, over }, all, each) {
    const from = portPoint(each.get(own.id) ?? own, port, "out");
    const box = over && each.get(over.id);
    return routeLinks(box ? all : [], [
      {
        from,
        to: box
          ? portPoint(box, over.port, "in")
          : { ...at, dx: -from.dx, dy: -from.dy },
      },
    ])[0];
  }

  /**
   * Those beside the first node, which the graph is read from.
   * @param {ReadonlyArray<import("./editor-geometry.js").NodeBox>} all
   * @param {boolean} isVertical
   */
  function firstOf(all, isVertical) {
    return all.filter((own) =>
      isVertical ? own.y < all[0].y + own.height : own.x < all[0].x + own.width,
    );
  }

  /**
   * Undo is for the graph it was made in.
   * @param {ReadonlyArray<N>} rows
   * @param {typeof rowsBy} by
   */
  function forget(rows, by) {
    const ids = new Set(rows.map(by.node));
    if (known.size > 0 && ids.size > 0 && ![...ids].some((id) => known.has(id)))
      [done, undone] = [[], []];
    if (ids.size > 0) known = ids;
  }

  /**
   * @param {import("./editor-geometry.js").Spot} spot
   * @param {ReadonlyArray<import("./editor-geometry.js").NodeBox>} all
   * @param {typeof lines} allLines
   */
  function optionId({ kind, id: own }, all, allLines) {
    const index = (kind === "node" ? all : allLines).findIndex(
      (each) => each.id === own,
    );
    return index < 0 ? undefined : `${uid}-${kind}-${index}`;
  }

  /**
   * Where a node is linked, for a screen reader.
   * @param {import("./editor-geometry.js").NodeBox} own
   * @param {typeof lines} all
   * @param {typeof byId} each
   * @param {typeof text} say
   */
  function describe({ id: own }, all, each, say) {
    /** @type {(end: "source" | "target", other: "source" | "target") => string} */
    const list = (end, other) =>
      all
        .filter((line) => line[end] === own)
        .map((line) =>
          [nameOf(line[other], each), line.name].filter(Boolean).join(", "),
        )
        .join("; ");
    const [from, to] = [list("target", "source"), list("source", "target")];
    return [from && say.from(from), to && say.to(to)]
      .filter(Boolean)
      .join(". ");
  }

  /**
   * @param {string} own
   * @param {typeof byId} each
   */
  function nameOf(own, each) {
    return each.get(own)?.label ?? own;
  }

  /** The view stays while the graph gets larger or smaller. */
  function hold() {
    transform ??= shown;
  }

  /**
   * @param {import("../utils/stage-view.js").StageView} next
   * @returns {boolean} Whether it has moved.
   */
  function move(next) {
    const kept = keepPart(next, box, size, PART);
    if (
      kept.k === shown.k &&
      Math.abs(kept.tx - shown.tx) < 0.5 &&
      Math.abs(kept.ty - shown.ty) < 0.5
    )
      return false;
    transform = kept;
    tip = null;
    dispatch("transform", kept);
    return true;
  }

  /** @param {number} factor */
  function zoom(factor, at = { x: size.width / 2, y: size.height / 2 }) {
    move(zoomBy(shown, factor, at));
  }

  function fit() {
    isWhole = true;
    transform = null;
    tip = null;
    dispatch("transform", whole);
  }

  /** @param {import("./edits.js").Edit<N, L>} edit */
  function commit(edit) {
    hold();
    const joined = joinMoves(done[done.length - 1], edit);
    ({ nodes, links } = applyEdit({ nodes, links }, edit, rowsBy));
    done = [...(joined ? done.slice(0, -1) : done), joined ?? edit].slice(
      -MOST_EDITS,
    );
    undone = [];
    dispatch("change", { type: edit.type, nodes, links });
  }

  /** Take back the last edit. */
  export function undo() {
    const edit = done[done.length - 1];
    if (!edit) return;
    hold();
    ({ nodes, links } = applyEdit({ nodes, links }, edit, rowsBy, true));
    done = done.slice(0, -1);
    undone = [...undone, edit];
    announce(text.undone);
    dispatch("change", { type: "undo", nodes, links });
  }

  /** Make the last edit again that was taken back. */
  export function redo() {
    const edit = undone[undone.length - 1];
    if (!edit) return;
    hold();
    ({ nodes, links } = applyEdit({ nodes, links }, edit, rowsBy));
    undone = undone.slice(0, -1);
    done = [...done, edit];
    announce(text.redone);
    dispatch("change", { type: "redo", nodes, links });
  }

  /**
   * Add rows as an edit, which undo takes back. A node without a place gets a
   * free one in the middle of the view.
   * @type {(rows: { nodes?: ReadonlyArray<N>; links?: ReadonlyArray<L> }) => Promise<void>}
   */
  export async function add({ nodes: more = [], links: moreLinks = [] }) {
    const middle = {
      x: stageBox.x + (stageBox.width - nodeWidth) / 2,
      y: stageBox.y + (stageBox.height - nodeHeight) / 2,
    };
    const added = {
      width: nodeWidth,
      height: nodeHeight,
      ports: [],
      label: "",
    };
    const taken = /** @type {import("./route-links.js").EditorBox[]} */ ([
      ...boxes,
    ]);
    const placed = more.map((row, i) => {
      const place = rowsBy.place(row) ?? findPlace(middle, added, taken, snap);
      taken.push({ ...added, ...place, id: rowsBy.node(row, i) });
      return { ...row, [x]: place.x, [y]: place.y };
    });
    commit({
      type: "add",
      places: [],
      added: {
        nodes: placed.map((row, i) => ({ row, at: nodes.length + i })),
        links: moreLinks.map((row, i) => ({ row, at: links.length + i })),
      },
    });
    if (placed.length === 0) return;
    const ids = placed.map(rowsBy.node);
    await tick();
    setSelection(ids, []);
    goTo({ kind: "node", id: ids[0] });
  }

  function arrangeAll() {
    const origin = {
      x: Math.min(...boxes.map((each) => each.x)),
      y: Math.min(...boxes.map((each) => each.y)),
    };
    const places = arrange(nodes.map(rowsBy.node), links.map(rowsBy.ends), {
      ...arranging,
      origin,
    });
    commit({
      type: "arrange",
      places: boxes.map((own) => ({
        id: own.id,
        from: { x: own.x, y: own.y },
        to: places.get(own.id) ?? own,
      })),
    });
    isWhole = false;
    transform = null;
    announce(text.arranged);
  }

  async function removeSelected() {
    const gone = nodes.flatMap((row, at) =>
      selectedNodes.has(rowsBy.node(row, at)) ? [{ row, at }] : [],
    );
    const goneLinks = links.flatMap((row, at) => {
      const ends = rowsBy.ends(row);
      return selectedLinks.has(rowsBy.link(row, at)) ||
        selectedNodes.has(ends.source) ||
        selectedNodes.has(ends.target)
        ? [{ row, at }]
        : [];
    });
    if (gone.length + goneLinks.length === 0) return;
    const isAllowed = dispatch(
      "remove",
      {
        nodes: gone.map(({ row }) => row),
        links: goneLinks.map(({ row }) => row),
      },
      { cancelable: true },
    );
    if (!isAllowed) return;
    const at = boxes.findIndex((own) => selectedNodes.has(own.id));
    const link = active?.kind === "link" ? active.id : null;
    const start = lines.find((line) => line.id === link)?.source;
    commit({
      type: "remove",
      places: [],
      removed: { nodes: gone, links: goneLinks },
    });
    setSelection([], []);
    announce(text.removed(gone.length, goneLinks.length));
    await tick();
    // The keys go on from where the link started, or from the node that took
    // the place of the one that is gone.
    if (!active || optionId(active, boxes, lines)) return;
    const next =
      (start && byId.get(start)) ||
      boxes[Math.min(Math.max(0, at), boxes.length - 1)];
    active = next ? { kind: "node", id: next.id } : null;
  }

  /**
   * @param {ReadonlyArray<string>} nodeIds
   * @param {ReadonlyArray<string>} linkIds
   */
  function setSelection(nodeIds, linkIds) {
    const isSame =
      nodeIds.length === selected.nodes.length &&
      linkIds.length === selected.links.length &&
      nodeIds.every((each) => selectedNodes.has(each)) &&
      linkIds.every((each) => selectedLinks.has(each));
    if (isSame) return;
    selected = { nodes: nodeIds, links: linkIds };
    dispatch("select", {
      nodes: nodeIds.flatMap((each) => byId.get(each)?.row ?? []),
      links: linkIds.flatMap(
        (each) => lines.find((line) => line.id === each)?.row ?? [],
      ),
    });
  }

  /**
   * @param {import("./editor-geometry.js").Spot} spot
   * @param {boolean} isAdded To the others, or taken from them.
   */
  function choose({ kind, id: own }, isAdded) {
    const [nodeIds, linkIds] = isAdded
      ? [selected.nodes.map(String), selected.links.map(String)]
      : [[], []];
    /** @param {string[]} list */
    const toggle = (list) =>
      list.includes(own) ? list.filter((each) => each !== own) : [...list, own];
    if (kind === "node") setSelection(toggle(nodeIds), linkIds);
    else setSelection(nodeIds, toggle(linkIds));
  }

  /** @param {import("./editor-geometry.js").Spot | null} next */
  function goTo(next) {
    active = next;
    if (!next) return;
    const own =
      next.kind === "node"
        ? byId.get(next.id)
        : boundsOf(
            [],
            lines.filter(({ id: each }) => each === next.id).map(pointsOf),
            0,
          );
    if (own) move(reveal(shown, own, size, PAD));
    if (draft && next.kind === "node") aim(next.id);
    placeTip(next);
  }

  /** @param {{ points: import("./route-links.js").Point[] }} line */
  function pointsOf({ points }) {
    return points;
  }

  /** @param {string} to */
  function aim(to) {
    if (!draft) return;
    const free = listFree(draft, boxes, wires).find(
      ({ box: own }) => own.id === to,
    );
    draft = { ...draft, over: free ? { id: to, port: free.port.id } : null };
  }

  function endDraft() {
    const own = draft;
    draft = null;
    if (!own?.over) return;
    const to = byId.get(own.over.id);
    if (!to) return;
    const detail = {
      source: own.box.key,
      target: to.key,
      ...(ports && { sourcePort: own.port, targetPort: own.over.port }),
    };
    if (!dispatch("connect", detail, { cancelable: true })) {
      announce(text.refused(own.box.label, to.label));
      return;
    }
    const row = /** @type {any} */ ({
      [source]: detail.source,
      [target]: detail.target,
      ...(ports && {
        [sourcePort]: detail.sourcePort,
        [targetPort]: detail.targetPort,
      }),
    });
    commit({
      type: "connect",
      places: [],
      added: { nodes: [], links: [{ row, at: links.length }] },
    });
    announce(text.connected(own.box.label, to.label));
  }

  /** The keys take the ports of a node in turn. */
  function startDraft() {
    if (!active) return;
    const own = active.kind === "node" && byId.get(active.id);
    if (!own) return;
    const outs = own.ports.filter(({ kind }) => kind === "out");
    const at = outs.findIndex(
      ({ id: each }) => draft?.box.id === own.id && each === draft.port,
    );
    const port = outs[(at + 1) % outs.length];
    if (!port) return;
    const end = portPoint(own, port.id, "out");
    draft = {
      box: own,
      port: port.id,
      at: { x: end.x + end.dx * PAD, y: end.y + end.dy * PAD },
      over: null,
    };
    announce(
      text.linking(own.label, outs.length > 1 ? (port.label ?? port.id) : ""),
    );
  }

  /**
   * @param {MouseEvent} event
   * @returns {import("./route-links.js").Point} On the drawing.
   */
  function pointOf({ clientX, clientY }) {
    if (!stage) return { x: 0, y: 0 };
    const { left, top } = stage.getBoundingClientRect();
    return {
      x: (clientX - left - stage.clientLeft - shown.tx) / shown.k,
      y: (clientY - top - stage.clientTop - shown.ty) / shown.k,
    };
  }

  /** @param {MouseEvent} event */
  function isOnMap({ target: hit }) {
    return hit instanceof Element && hit.closest(".bx--viz-canvas__map");
  }

  /**
   * @param {import("./route-links.js").Point} point
   * @returns {import("./editor-geometry.js").Spot | null}
   */
  function spotAt(point) {
    const own = boxAt(boxes, point);
    if (own) return { kind: "node", id: own.id };
    const line =
      lines.find(({ spot }) => spot && isIn(nameArea(spot), point)) ??
      lineAt(lines, point, shown.k);
    return line ? { kind: "link", id: line.id } : null;
  }

  /**
   * What a drag from here does.
   * @param {MouseEvent} event
   */
  function gestureAt(event) {
    if (isOnMap(event)) return "none";
    const point = pointOf(event);
    if (portAt(outPorts, point, shown.k)) return "link";
    if (boxAt(boxes, point)) return readonly ? "pan" : "move";
    return event.shiftKey ? "sweep" : "pan";
  }

  /** @param {PointerEvent} event */
  function onDragStart(event) {
    isByKey = false;
    hasDragged = false;
    draft = null;
    const point = pointOf(event);
    const gesture = gestureAt(event);
    if (gesture === "none") return false;
    active = spotAt(point);
    if (gesture === "pan") return false;
    if (gesture === "sweep") {
      sweep = { from: point, to: point };
    } else if (gesture === "link") {
      const port = portAt(outPorts, point, shown.k);
      if (port)
        draft = { box: port.box, port: port.port.id, at: point, over: null };
    } else if (active) {
      const own = byId.get(active.id);
      if (own) drag = { ids: [], lead: own, from: point, to: point };
    }
  }

  /** @param {PointerEvent} event */
  function onDragMove(event) {
    const to = pointOf(event);
    if (drag) {
      const far = Math.hypot(to.x - drag.from.x, to.y - drag.from.y);
      if (drag.ids.length === 0) {
        if (far * shown.k < DRAG || !active) return;
        hold();
        if (!selectedNodes.has(active.id)) setSelection([active.id], []);
        drag = { ...drag, ids: selected.nodes.map(String) };
      }
      drag = { ...drag, to };
    } else if (sweep) {
      sweep = { ...sweep, to };
    } else if (draft) {
      const near = portAt(inPorts, to, shown.k);
      const own = near?.box ?? boxAt(boxes, to);
      draft = { ...draft, at: to, over: null };
      if (near) draft.over = { id: near.box.id, port: near.port.id };
      else if (own) aim(own.id);
    } else return;
    tip = null;
    hasDragged = true;
  }

  /** @param {PointerEvent} [event] */
  function onDragEnd(event) {
    const [moved, swept] = [drag && shift, sweep];
    const ids = drag?.ids ?? [];
    drag = null;
    sweep = null;
    if (event?.type === "pointercancel") {
      draft = null;
      return;
    }
    if (moved && (moved.x !== 0 || moved.y !== 0)) {
      commit({
        type: "move",
        places: ids.flatMap((each) => {
          const own = byId.get(each);
          if (!own) return [];
          const to = { x: own.x, y: own.y };
          return [
            { id: each, from: { x: to.x - moved.x, y: to.y - moved.y }, to },
          ];
        }),
      });
    }
    if (swept) {
      const area = areaOf(swept.from, swept.to);
      setSelection(
        boxes.filter((own) => isOver(own, area)).map((own) => own.id),
        [],
      );
    }
    if (draft) endDraft();
  }

  /** @param {MouseEvent} event */
  function onClick(event) {
    if (hasDragged) {
      hasDragged = false;
      return;
    }
    const spot = spotAt(pointOf(event));
    const isAdded = event.shiftKey || event.metaKey || event.ctrlKey;
    if (spot) choose(spot, isAdded);
    else if (!isAdded) setSelection([], []);
  }

  /** @param {MouseEvent} event */
  function onHover(event) {
    if (event.buttons > 0) return;
    const next = isOnMap(event) ? null : spotAt(pointOf(event));
    if (next?.id === pointed?.id && next?.kind === pointed?.kind) return;
    pointed = next;
    placeTip(next);
  }

  /**
   * A name that is whole needs no box to say it again.
   * @param {import("./editor-geometry.js").Spot | null} spot
   */
  async function placeTip(spot) {
    tip = null;
    if (!spot) return;
    await tick();
    const index = boxes.findIndex((own) => own.id === spot.id);
    const own = boxes[index];
    /** @type {{ title: string; x: number; y: [number, number] } | null} */
    let found = null;
    if (spot.kind === "node" && own) {
      const name = document
        .getElementById(`${uid}-node-${index}`)
        ?.querySelector(".bx--viz-canvas__name");
      if (name && name.scrollHeight > name.clientHeight + 1)
        found = {
          title: own.label,
          x: own.x + own.width / 2,
          y: [own.y, own.y + own.height],
        };
    } else if (spot.kind === "link") {
      const line = lines.find((each) => each.id === spot.id);
      if (line?.spot?.isCut) {
        const area = nameArea(line.spot);
        found = {
          title: line.name,
          x: area.x + area.width / 2,
          y: [area.y, area.y + area.height],
        };
      }
    }
    if (!found) return;
    tip = {
      title: found.title,
      rows: [],
      x: (found.x * shown.k + shown.tx) / size.width,
      y: [found.y[0] * shown.k + shown.ty, found.y[1] * shown.k + shown.ty],
    };
  }

  function onFocus() {
    if (!stage?.matches(":focus-visible")) return;
    isByKey = true;
    if (!activeId && boxes[0]) goTo({ kind: "node", id: boxes[0].id });
  }

  function onBlur() {
    isByKey = false;
    tip = null;
    draft = null;
  }

  /** @param {KeyboardEvent} event */
  function onKeydown(event) {
    if (event.altKey || !takeKey(event)) return;
    isByKey = true;
    event.preventDefault();
    event.stopPropagation();
  }

  /**
   * @param {KeyboardEvent} event
   * @returns {boolean} Whether the key does something here.
   */
  function takeKey({ key, shiftKey, ctrlKey, metaKey }) {
    if (ctrlKey || metaKey) return takeCommand(key.toLowerCase(), shiftKey);
    if (shiftKey && key.startsWith("Arrow")) {
      nudge(key);
      return !readonly;
    }
    switch (key) {
      case "+":
      case "=":
        zoom(ZOOM);
        return true;
      case "-":
        zoom(1 / ZOOM);
        return true;
      case "0":
        fit();
        return true;
      case "Escape":
        return cancel();
      case "Delete":
      case "Backspace":
        if (readonly) return false;
        removeActive();
        return true;
      case "c":
      case "C":
        if (readonly) return false;
        startDraft();
        return true;
      case "Enter":
      case " ":
        if (draft) endDraft();
        else if (active) choose(active, key === " ");
        return true;
      default: {
        const next = goByKey(
          draft ? key.replace("Left", "Up").replace("Right", "Down") : key,
          boxes.map((own) => own.id),
          lines,
          activeId ? active : null,
        );
        if (next) goTo(next);
        return next !== null;
      }
    }
  }

  /**
   * @param {string} key
   * @param {boolean} isShift
   */
  function takeCommand(key, isShift) {
    if (key === "a") {
      setSelection(
        boxes.map((own) => own.id),
        [],
      );
      return true;
    }
    if (readonly || (key !== "z" && key !== "y")) return false;
    if (key === "y" || isShift) redo();
    else undo();
    return true;
  }

  function cancel() {
    if (draft || drag || sweep) {
      hasDragged = drag !== null || sweep !== null;
      draft = null;
      drag = null;
      sweep = null;
      announce(text.canceled);
      return true;
    }
    // Leaves a dialog around the editor open while something is selected.
    const had = selected.nodes.length + selected.links.length > 0;
    setSelection([], []);
    return had;
  }

  /** @param {string} key */
  async function nudge(key) {
    if (readonly || active?.kind !== "node") return;
    const own = active.id;
    const step = snap || 1;
    const right = { ArrowLeft: -step, ArrowRight: step }[key] ?? 0;
    const down = { ArrowUp: -step, ArrowDown: step }[key] ?? 0;
    commit({
      type: "move",
      isNudge: true,
      places: boxes
        .filter(({ id: each }) =>
          selectedNodes.has(own) ? selectedNodes.has(each) : each === own,
        )
        .map(({ id: each, x: left, y: top }) => ({
          id: each,
          from: { x: left, y: top },
          to: { x: left + right, y: top + down },
        })),
    });
    await tick();
    const moved = byId.get(own);
    if (!moved) return;
    move(reveal(shown, moved, size, PAD));
    announce(text.moved(moved.x, moved.y));
  }

  async function removeActive() {
    if (!active) return;
    const isIn = (active.kind === "node" ? selectedNodes : selectedLinks).has(
      active.id,
    );
    if (!isIn) choose(active, false);
    await tick();
    removeSelected();
  }

  /**
   * A button that has nothing left to do is disabled, which would lose the
   * focus.
   * @param {() => void} run
   */
  async function press(run) {
    const button = document.activeElement;
    run();
    await tick();
    if (button?.matches(":disabled")) stage?.focus();
  }
</script>

<ChartFrame
  bind:ref
  {title}
  {subtitle}
  drawn={false}
  {loading}
  {error}
  {errorText}
  {emptyText}
  empty={boxes.length === 0}
  height={room || height}
  {tip}
  {...$$restProps}
  on:resize={({ detail: next }) => {
    measured = next.width;
    room = next.height;
  }}
>
  <!-- One stop for the keyboard. The nodes and the links are its options. -->
  <div
    bind:this={stage}
    class:bx--viz-canvas={true}
    class:bx--viz-canvas--cut={isCut}
    class:bx--viz-editor={true}
    class:bx--viz-editor--snapping={!readonly && snap > 0}
    class:bx--viz-editor--moving={drag !== null && drag.ids.length > 0}
    class:bx--viz-editor--linking={draft !== null}
    style:--bx-viz-dots="{dots}px"
    style:--bx-viz-dots-x="{shown.tx - dots / 2}px"
    style:--bx-viz-dots-y="{shown.ty - dots / 2}px"
    role="listbox"
    tabindex="0"
    aria-multiselectable="true"
    aria-label={title || $$restProps["aria-label"]}
    aria-describedby="{uid}-keys"
    aria-activedescendant={activeId ?? undefined}
    dir="ltr"
    use:stagePointer={{
      onMove: (right, down, isWheel) =>
        move(
          isWheel
            ? scrollBy(shown, { x: right, y: down }, box, size)
            : { k: shown.k, tx: shown.tx + right, ty: shown.ty + down },
        ),
      onZoom: zoom,
      accept: (event) => gestureAt(event) === "pan",
    }}
    use:pointerDrag={{
      onStart: onDragStart,
      onMove: onDragMove,
      onEnd: onDragEnd,
    }}
    on:mousemove={onHover}
    on:mouseleave={() => {
      pointed = null;
      tip = null;
    }}
    on:click={onClick}
    on:keydown={onKeydown}
    on:focus={onFocus}
    on:blur={onBlur}
  >
    <div
      class:bx--viz-canvas__world={true}
      style:transform="translate({shown.tx}px, {shown.ty}px) scale({shown.k})"
    >
      <svg
        class:bx--viz-canvas__links={true}
        width="1"
        height="1"
        aria-hidden="true"
      >
        {#if focusedLine}
          <path
            class:bx--viz-editor__ring={true}
            d={lineOf(focusedLine.points)}
          />
          <path
            class:bx--viz-editor__ring={true}
            class:bx--viz-editor__ring--gap={true}
            d={lineOf(focusedLine.points)}
          />
        {/if}
        {#each [lines, selectedLines] as own, i (i === 0 ? "all" : "selected")}
          <g class:bx--viz-canvas__links--active={i === 1}>
            {#each own as line (line.id)}
              <path class:bx--viz-canvas__line={true} d={lineOf(line.points)} />
              <path class:bx--viz-canvas__head={true} d={headOf(line.points)} />
            {/each}
          </g>
        {/each}
        {#each lines as line (line.id)}
          {#if line.spot}
            {@const spot = line.spot}
            {#each spot.lines as part, i (`${i} ${part}`)}
              <text
                class:bx--viz-editor__link-name={true}
                x={spot.x}
                y={spot.y + 16 * i}
                text-anchor={spot.anchor}>{part}</text
              >
            {/each}
          {/if}
        {/each}
      </svg>
      {#each boxes as own, i (own.id)}
        <div
          class:bx--viz-canvas__node={true}
          class:bx--viz-canvas__node--selected={selectedNodes.has(own.id)}
          class:bx--viz-editor__node={!readonly}
          class:bx--viz-editor__node--focused={focused?.kind === "node" &&
            focused.id === own.id}
          class:bx--viz-editor__node--over={draft?.over?.id === own.id}
          id="{uid}-node-{i}"
          role="option"
          aria-selected={selectedNodes.has(own.id) ? "true" : "false"}
          style:left="{own.x}px"
          style:top="{own.y}px"
          style:width="{own.width}px"
          style:height="{own.height}px"
        >
          <slot
            name="node"
            node={{ id: own.id, label: own.label, row: own.row }}
            selected={selectedNodes.has(own.id)}
          >
            <span class:bx--viz-canvas__name={true}>{own.label}</span>
          </slot>
          <span class:bx--visually-hidden={true}
            >{describe(own, lines, byId, text)}</span
          >
        </div>
      {/each}
      {#each lines as line, i (line.id)}
        <div
          class:bx--visually-hidden={true}
          id="{uid}-link-{i}"
          role="option"
          aria-selected={selectedLinks.has(line.id) ? "true" : "false"}
        >
          {text.link(
            nameOf(line.source, byId),
            nameOf(line.target, byId),
            line.name,
          )}
        </div>
      {/each}
      {#if draftLine}
        <svg
          class:bx--viz-canvas__links={true}
          class:bx--viz-editor__draft={true}
          width="1"
          height="1"
          aria-hidden="true"
        >
          <path class:bx--viz-editor__draft-line={true} d={lineOf(draftLine)} />
          <path class:bx--viz-editor__draft-head={true} d={headOf(draftLine)} />
        </svg>
      {/if}
      {#each [...outPorts, ...inPorts] as { key, port, box: own, end } (`${port.kind} ${key}`)}
        <span
          class:bx--viz-editor__port={true}
          class:bx--viz-editor__port--on={draft
            ? port.kind === "out"
              ? draft.box.id === own.id && draft.port === port.id
              : draft.over?.id === own.id && draft.over.port === port.id
            : selectedNodes.has(own.id)}
          style:left="{end.x}px"
          style:top="{end.y}px"
        ></span>
      {/each}
      {#if sweep}
        {@const area = areaOf(sweep.from, sweep.to)}
        <div
          class:bx--viz-editor__sweep={true}
          style:left="{area.x}px"
          style:top="{area.y}px"
          style:width="{area.width}px"
          style:height="{area.height}px"
        ></div>
      {/if}
    </div>
    {#if minimap && isCut && size.width >= LEAST_MAP}
      <StageMap
        nodes={boxes}
        box={boundsOf([box, stageBox], [], 0)}
        {shown}
        {size}
        active={active?.kind === "node" ? byId.get(active.id) : undefined}
        on:go={({ detail: point }) => move(centerOn(shown.k, point, size))}
      />
    {/if}
  </div>
  <p id="{uid}-keys" class:bx--visually-hidden={true}>
    {readonly ? text.keys : `${text.keys} ${text.editKeys}`}
  </p>
  <span role="status" aria-live="polite" class:bx--visually-hidden={true}
    >{announcement}</span
  >
  <svelte:fragment slot="actions">
    <slot name="actions" />
    {#if controls && !loading && !error && boxes.length > 0}
      <div class:bx--viz-canvas__controls={true}>
        {#if !readonly}
          {#each [{ label: labels.undo, icon: Undo, run: undo, isOff: done.length === 0 }, { label: labels.redo, icon: Redo, run: redo, isOff: undone.length === 0 }, { label: labels.remove, icon: TrashCan, run: removeSelected, isOff: !hasSelection }, { label: labels.arrange, icon: Flow, run: arrangeAll, isOff: false }] as { label: iconDescription, icon, run, isOff } (icon)}
            <Button
              kind="ghost"
              size="small"
              {icon}
              {iconDescription}
              tooltipPosition="bottom"
              tooltipAlignment="end"
              disabled={isOff}
              on:click={() => press(run)}
            />
          {/each}
        {/if}
        {#each [{ label: labels.zoomIn, icon: ZoomIn, run: () => zoom(ZOOM) }, { label: labels.zoomOut, icon: ZoomOut, run: () => zoom(1 / ZOOM) }, { label: labels.fit, icon: FitToScreen, run: fit }] as { label: iconDescription, icon, run } (icon)}
          <Button
            kind="ghost"
            size="small"
            {icon}
            {iconDescription}
            tooltipPosition="bottom"
            tooltipAlignment="end"
            on:click={run}
          />
        {/each}
      </div>
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartFrame>
