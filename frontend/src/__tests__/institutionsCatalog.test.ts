import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/institutions/route";

describe("/api/institutions catalog & search", () => {
  it("finds premier institutes by acronym (IIT, DAIICT, LPU) and merges indian-colleges", async () => {
    const reqIIT = new NextRequest("http://localhost:3000/api/institutions?q=iit+bombay");
    const resIIT = await GET(reqIIT);
    expect(resIIT.status).toBe(200);
    const dataIIT = (await resIIT.json()) as { options: Array<{ value: string }> };
    expect(dataIIT.options.some((o) => o.value.includes("Indian Institute of Technology Bombay"))).toBe(true);

    const reqDAIICT = new NextRequest("http://localhost:3000/api/institutions?q=daiict");
    const resDAIICT = await GET(reqDAIICT);
    const dataDAIICT = (await resDAIICT.json()) as { options: Array<{ value: string }> };
    expect(dataDAIICT.options.some((o) => o.value.includes("DAIICT"))).toBe(true);

    const reqLPU = new NextRequest("http://localhost:3000/api/institutions?q=lpu");
    const resLPU = await GET(reqLPU);
    const dataLPU = (await resLPU.json()) as { options: Array<{ value: string }> };
    expect(dataLPU.options.some((o) => o.value.includes("Lovely Professional University"))).toBe(true);
  });

  it("handles state filtering including normalized Chhattisgarh / Uttarakhand spellings", async () => {
    const reqState = new NextRequest("http://localhost:3000/api/institutions?q=nit&state=Chhattisgarh");
    const resState = await GET(reqState);
    expect(resState.status).toBe(200);
    const dataState = (await resState.json()) as { options: Array<{ value: string; state?: string }> };
    expect(dataState.options.some((o) => o.value.includes("Raipur"))).toBe(true);
  });
});
