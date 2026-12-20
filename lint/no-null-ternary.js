// Custom Oxlint rule: in JSX, prefer `condition && <Element />` over
// `condition ? <Element /> : null`.

const rule = {
  meta: {
    type: "problem",
    docs: {
      description: "Use && instead of a ternary with a null branch in JSX.",
    },
    messages: {
      useLogicalAnd: "Use && instead of a ternary with a null branch in JSX.",
    },
  },
  create(context) {
    return {
      ConditionalExpression(node) {
        if (node.parent?.type !== "JSXExpressionContainer") {
          return;
        }

        const alternate = node.alternate;

        if (alternate && alternate.type === "Literal" && alternate.value === null) {
          context.report({ node, messageId: "useLogicalAnd" });
        }
      },
    };
  },
};

const plugin = {
  meta: { name: "thinker" },
  rules: { "no-null-ternary": rule },
};

export default plugin;
