// One quarter of the layout sweep (helpers/layout-sweep.ts): the fixture
// pages from e to m, one per case. A PR runs the pages its change reaches,
// which bivium lists (helpers/bivium-cases.ts).
// @depends-on-each e2e/fixtures/[e-m]*.html
// @reads e2e/__plautus__/layout-sweep/**
import { layoutSweep } from "./helpers/layout-sweep";

layoutSweep(2);
