// One quarter of the layout sweep (helpers/layout-sweep.ts): the fixture
// pages from n to s, one per case. A PR runs the pages its change reaches,
// which bivium lists (helpers/bivium-cases.ts).
// @depends-on-each e2e/fixtures/[n-s]*.html
// @reads e2e/__plautus__/layout-sweep/**
import { layoutSweep } from "./helpers/layout-sweep";

layoutSweep(3);
