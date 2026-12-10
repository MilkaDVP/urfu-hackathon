import type { ComponentType } from "react";
import { SLIDES } from "../content/slides";
import { Slide01 } from "./s1";
import { Slide02a, Slide02b, Slide02c } from "./s2";
import { Slide03a, Slide03b } from "./s3";
import { Slide04a, Slide04b, Slide04c, Slide04d } from "./s4";
import { Slide05a, Slide05b, Slide05c } from "./s5";
import { Slide06a, Slide06b, Slide06c, Slide06d, Slide06e } from "./s6";
import { Slide07a, Slide07b } from "./s7";
import { Slide08a, Slide08b } from "./s8";
import { Slide09a, Slide09b } from "./s9";

const MAP: Record<string, ComponentType<{ active: boolean }>> = {
  "01": Slide01,
  "02a": Slide02a,
  "02b": Slide02b,
  "02c": Slide02c,
  "03a": Slide03a,
  "03b": Slide03b,
  "04a": Slide04a,
  "04b": Slide04b,
  "04c": Slide04c,
  "04d": Slide04d,
  "05a": Slide05a,
  "05b": Slide05b,
  "05c": Slide05c,
  "06a": Slide06a,
  "06b": Slide06b,
  "06c": Slide06c,
  "06d": Slide06d,
  "06e": Slide06e,
  "07a": Slide07a,
  "07b": Slide07b,
  "08a": Slide08a,
  "08b": Slide08b,
  "09a": Slide09a,
  "09b": Slide09b,
};

export const SLIDE_COMPONENTS = SLIDES.map((s) => MAP[s.id]);
