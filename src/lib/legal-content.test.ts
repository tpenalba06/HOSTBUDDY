import { expect, it } from "vitest";
import * as content from "./legal-content";

it("keeps internal review notes out of the visitor payload and labels the draft", () => {
  expect(content.legalRevision).toContain("en attente de validation");
  expect(content.legalDocuments.length).toBeGreaterThan(0);
  expect(JSON.stringify(content)).not.toMatch(
    /legalPublicationGaps|dossier privé|chiffre d’affaires déclaré|documents professionnels de juin/i,
  );
});
