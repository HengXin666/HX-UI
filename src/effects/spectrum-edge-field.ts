/**
 * Edge light motion for Spectrum mode="edge", measured from the reference loop: a field around the rim whose positive parts glow.
 * field(u, phase) = bias + Re sum C[c, m] e^(i 2pi (c u - m phase)), u the share of the rim clockwise from the start of the top edge.
 * C covers c = 0 with m = 1..8 then c = 1..24 with m = -8..8, packed as int8 (re, im) pairs times SCALE; integer counts keep loop and rim seamless.
 */
const PACKED =
  "53v91Q76/vXh//8B+QAF/Pr8BAD/+AQC+wrxF/f99VItBFvi6EDi6QP5CPTz8hL8/AMAAPv9DfkMDwMDB/D8BPg5h9jltv+xFAQDAgsA/v3w9wv+AAEEA/wH" +
  "/fL9CALo7QogH9an4OEB6AAT+RAA+BT6BwrxBQMG+AYDCP4DAvb8A+7vCwDj/uz/ABb3AgMABxb2DP37Bvj7/QD69fkMAgcAAAw39hAQ5esSIAApAQP79fb7" +
  "CAEEDfwBAfwE8wT39/r/9vEFDPkBBt/i+w/6/gQDBeoL9PcBAQEGAwMCA/wNDPcI/Q37Bg4B3gkT9x8gBPoVCA4Y/AcB8AAF/QME/v0F/vsF9f4AAvv0Fv7p" +
  "IBj1JAj+6RH+/AUJBwUC9QH9/gH3Avj7CPMQ9gH26uka5PMe9fsC+wL6BgEABQgLBggDBfkAAvr3BwAE/AwCEfr7AxXjGRvzCvsOAfUA9/0C+gIB/AABAv3/" +
  "BAIE//kEFgD5BBIEAvUXBAjy/AQD6f78AQX5//kFAgP/BP7+9//y9wH27/cG7wgA8f7v6wHzDv0G+AcF+AL9/fcECAb7AgAGA/kKBO4IDfsAG+/zBvIH/gYG" +
  "AwsGDwAF/wf7+wD//P0CBAIADvv7Ahv68Qn+9gAE/Af6+PgE9/sG+gcBBgIA/AMAA/sB/f0DBfIA/PbzGf/9DvkA+AH4BAQAAwMG/wED/foFAP0DBA76BwP3" +
  "9/8J9wYNAPcDAAABAgT+DgH/Bf8AAPkM//T4+AYHBPkIAwIVAwv78gfwBQkKEwkNAPsFAAMG//YHAwQB9QUI8PQE+/QIEPwNAPH/CPkKAgEN+g/zAPoB+AH9" +
  "BPYA+vkKDfn0+AUOCRYC7/cA7AMDFwYDBfMD+gD3BPz7Df/1AQ0F/gID7wcF//wADvEEEwAN6fv++fvx+vcDCf4FBwD3BAT+AAMAAAkUAxsA3AAB8RwBARbt" +
  "B+bwAvgH8gYDCQD7/QQBAALq/Pv4Cvz3/v4BAPwH9Qn06gz99fnw8hT4/gYD9f8A9gT18fgY/vYT6e8U/hj7BAXiBQDlAgUOCBTw5g7uBv8JAw4HCOYGBAIB" +
  "+PMDCBMVBOz35OwI/gbs7AjvFQUB+Q==";
const SCALE = 0.00094488;
const MAX_C = 24;
const MAX_M = 8;

export const EDGE_FIELD = {
  bias: -0.1840,
  /** Field units over which a filament fades in; smaller is crisper */
  soft: 0.1200,
  /** Overexposure: overlapping bands clip to the core color */
  gain: 2.1,
  /** Filament brightness relative to the core color */
  level: 0.8939,
};

/** [cycles around the rim, laps per loop, re, im] */
export function edgeModes(): [number, number, number, number][] {
  const raw = atob(PACKED);
  const out: [number, number, number, number][] = [];
  let k = 0;
  for (let c = 0; c <= MAX_C; c++) {
    for (let m = c ? -MAX_M : 1; m <= MAX_M; m++) {
      const re = (raw.charCodeAt(k++) << 24) >> 24;
      const im = (raw.charCodeAt(k++) << 24) >> 24;
      if (re || im) out.push([c, m, re * SCALE, im * SCALE]);
    }
  }
  return out;
}
