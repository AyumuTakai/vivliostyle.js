import * as adapt_base from "../../../src/vivliostyle/base";
import * as adapt_layoutretryers from "../../../src/vivliostyle/layout-retryers";

describe("layout-retryers", function () {
  describe("AbstractLayoutRetryer", function () {
    class NeverAcceptedRetryer
      extends adapt_layoutretryers.AbstractLayoutRetryer
    {
      constructor() {
        super();
        this.layoutCount = 0;
      }

      resolveLayoutMode() {
        return {
          doLayout: () => {
            this.layoutCount++;
            // Lay out asynchronously, as the layout of a column does, so that
            // the retries do not grow the call stack.
            return new Promise((resolve) => setTimeout(() => resolve(null), 0));
          },
          accept: () => false,
          postLayout: () => false,
        };
      }

      saveState(nodeContext) {
        this.initialPosition = nodeContext;
      }

      restoreState() {}

      clearNodes() {}
    }

    it("stops retrying a layout that is never accepted (Issue #2405)", function (done) {
      const retryer = new NeverAcceptedRetryer();
      retryer.layout({}, {}).then(
        () => {
          fail("The layout must not be accepted");
          done();
        },
        (err) => {
          expect(err instanceof adapt_base.LayoutLoopError).toBe(true);
          expect(err.message).toBe(
            "Layout loop detected: the layout was retried 1000 times",
          );
          expect(retryer.layoutCount).toBe(1001);
          done();
        },
      );
    });
  });
});
