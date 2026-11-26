import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

function createFetchProducts(fetchMock) {
  const source = readFileSync(
    new URL("../src/views/layouts/master.twig", import.meta.url),
    "utf8",
  );
  const start = source.indexOf("  function whenSalla");
  const end = source.indexOf("  var ARROW", start);
  assert.ok(start >= 0 && end > start, "Salla product fetch helpers must exist");

  const salla = {
    onReady: (callback) => callback(),
    product: { fetch: fetchMock },
  };
  const context = vm.createContext({ window: { salla }, salla, setTimeout });
  vm.runInContext(
    `${source.slice(start, end)}\nglobalThis.fetchProducts = fetchProducts;`,
    context,
  );
  return context.fetchProducts;
}

test("three category IDs are sent to Salla separately in the required array format", async () => {
  for (const categoryId of [101, 202, 303]) {
    const calls = [];
    const fetchProducts = createFetchProducts(async (query) => {
      calls.push(query);
      return { data: [] };
    });

    const products = await fetchProducts("categories", String(categoryId), 49);

    assert.deepEqual(products, []);
    assert.equal(calls.length, 1, "an empty category must not trigger another product query");
    assert.deepEqual(JSON.parse(JSON.stringify(calls[0])), {
      source: "categories",
      source_value: [String(categoryId)],
      limit: 49,
    });
  }
});
