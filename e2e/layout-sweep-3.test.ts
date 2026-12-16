// One quarter of the layout sweep (helpers/layout-sweep.ts). It opens a
// fixture page per case: a PR runs the pages its change reaches, which
// bivium lists in `BIVIUM_CASES`.
// @depends-on-each e2e/fixtures/*.html
// @reads e2e/__plautus__/layout-sweep/**
import { layoutSweep } from "./helpers/layout-sweep";

layoutSweep(3, 4);
