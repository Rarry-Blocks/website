(function () {
  const printed = new Map();
  let layer = null;

  const DEFAULT_FONT = "Arial";
  const DEFAULT_SIZE = 24;
  const PROPERTIES = [
    "content",
    "x",
    "y",
    "color",
    "size",
    "font",
    "rotation",
    "opacity",
    "visible"
  ];

  const textField = (value) => ({
    kind: Rarry.InputType.VALUE,
    type: null,
    default: value,
    shadow: "String"
  });

  const numberField = (value) => ({
    kind: Rarry.InputType.VALUE,
    type: "Number",
    default: value,
    shadow: "Number"
  });

  const idField = () => textField("text1");

  Rarry.registerExtension({
    id: "printedText",

    category: {
      name: "Printed Text",
      color: "#5e8a4c"
    },

    blocks: [
      {
        id: "print",
        type: Rarry.BlockType.STATEMENT,
        text: "print [TEXT] at x [X] y [Y] with id [ID]",
        tooltip:
          "Print text on the stage. Printing with an ID that is already in use replaces that text.",
        fields: {
          TEXT: textField("Hello"),
          X: numberField(0),
          Y: numberField(0),
          ID: idField()
        }
      },
      {
        id: "setContent",
        type: Rarry.BlockType.STATEMENT,
        text: "set content of text [ID] to [VALUE]",
        tooltip: "Change the words of a printed text.",
        fields: {
          ID: idField(),
          VALUE: textField("Hello")
        }
      },
      {
        id: "setPos",
        type: Rarry.BlockType.STATEMENT,
        text: "set [MENU] of text [ID] to [VALUE]",
        tooltip: "Move a printed text to a horizontal or vertical position.",
        fields: {
          MENU: {
            kind: Rarry.InputType.MENU,
            items: ["x", "y"]
          },
          ID: idField(),
          VALUE: numberField(0)
        }
      },
      {
        id: "changePos",
        type: Rarry.BlockType.STATEMENT,
        text: "change [MENU] of text [ID] by [VALUE]",
        tooltip: "Move a printed text horizontally or vertically by an amount.",
        fields: {
          MENU: {
            kind: Rarry.InputType.MENU,
            items: ["x", "y"]
          },
          ID: idField(),
          VALUE: numberField(10)
        }
      },
      {
        id: "changeY",
        type: Rarry.BlockType.STATEMENT,
        text: "change y of text [ID] by [VALUE]",
        tooltip: "Move a printed text vertically by an amount.",
        fields: {
          ID: idField(),
          VALUE: numberField(10)
        }
      },
      {
        id: "setColor",
        type: Rarry.BlockType.STATEMENT,
        text: "set color of text [ID] to [VALUE]",
        tooltip:
          "Change the color of a printed text using a hex code such as #5e8a4c.",
        fields: {
          ID: idField(),
          VALUE: textField("#000000")
        }
      },
      {
        id: "setSize",
        type: Rarry.BlockType.STATEMENT,
        text: "set size of text [ID] to [VALUE]",
        tooltip: "Change the font size of a printed text, in pixels.",
        fields: {
          ID: idField(),
          VALUE: numberField(DEFAULT_SIZE)
        }
      },
      {
        id: "setFont",
        type: Rarry.BlockType.STATEMENT,
        text: "set font of text [ID] to [VALUE]",
        tooltip: "Change the font family of a printed text, such as Arial.",
        fields: {
          ID: idField(),
          VALUE: textField(DEFAULT_FONT)
        }
      },
      {
        id: "setRotation",
        type: Rarry.BlockType.STATEMENT,
        text: "set rotation of text [ID] to [VALUE]",
        tooltip: "Rotate a printed text to an angle in degrees.",
        fields: {
          ID: idField(),
          VALUE: numberField(0)
        }
      },
      {
        id: "setOpacity",
        type: Rarry.BlockType.STATEMENT,
        text: "set opacity of text [ID] to [VALUE]",
        tooltip: "Change how transparent a printed text is, from 0 to 100.",
        fields: {
          ID: idField(),
          VALUE: numberField(100)
        }
      },
      {
        id: "show",
        type: Rarry.BlockType.STATEMENT,
        text: "show text [ID]",
        tooltip: "Make a printed text visible.",
        fields: {
          ID: idField()
        }
      },
      {
        id: "hide",
        type: Rarry.BlockType.STATEMENT,
        text: "hide text [ID]",
        tooltip: "Hide a printed text without deleting it.",
        fields: {
          ID: idField()
        }
      },
      {
        id: "delete",
        type: Rarry.BlockType.STATEMENT,
        text: "delete text [ID]",
        tooltip: "Remove a printed text from the stage.",
        fields: {
          ID: idField()
        }
      },
      {
        id: "clearAll",
        type: Rarry.BlockType.STATEMENT,
        text: "delete all printed text",
        tooltip: "Remove every printed text from the stage.",
        fields: {}
      },
      {
        id: "get",
        type: Rarry.BlockType.OUTPUT,
        text: "[PROPERTY] of text [ID]",
        tooltip: "Get a property of a printed text.",
        outputShape: Rarry.BlockShape.STRING,
        fields: {
          PROPERTY: {
            kind: Rarry.InputType.MENU,
            items: PROPERTIES,
            default: "content"
          },
          ID: idField()
        }
      },
      {
        id: "exists",
        type: Rarry.BlockType.OUTPUT,
        text: "does text [ID] exist?",
        tooltip: "Check whether a text with this ID is printed on the stage.",
        outputType: "Boolean",
        outputShape: 1,
        fields: {
          ID: idField()
        }
      }
    ],

    code: {
      print({ TEXT, X, Y, ID }) {
        const id = String(ID ?? "");
        if (id === "") return;

        const old = findText(id);
        if (old) old.destroy();

        const style = new Rarry.pixi.TextStyle({
          fill: 0x000000,
          fontFamily: DEFAULT_FONT,
          fontSize: DEFAULT_SIZE
        });
        const text = new Rarry.pixi.Text(String(TEXT ?? ""), style);
        text.anchor.set(0.5, 0.5);
        text.x = toNumber(X, 0);
        text.y = -toNumber(Y, 0);

        getLayer().addChild(text);
        printed.set(id, text);
      },

      setContent({ ID, VALUE }) {
        const text = findText(ID);
        if (text) text.text = String(VALUE ?? "");
      },

      setPos({ ID, MENU, VALUE }) {
        const text = findText(ID);
        if (text) {
          if (MENU === "x") {
            text.x = toNumber(VALUE, text.x);
          } else if (MENU === "y") {
            text.y = -toNumber(VALUE, -text.y);
          }
        }
      },

      changePos({ ID, MENU, VALUE }) {
        const text = findText(ID);
        if (text) {
          if (MENU === "x") {
            text.x += toNumber(VALUE, 0);
          } else if (MENU === "y") {
            text.y -= toNumber(VALUE, 0);
          }
        }
      },

      setColor({ ID, VALUE }) {
        const text = findText(ID);
        const color = parseColor(VALUE);
        if (text && color !== null) text.style.fill = color;
      },

      setSize({ ID, VALUE }) {
        const text = findText(ID);
        if (text) {
          text.style.fontSize = Math.max(
            1,
            toNumber(VALUE, text.style.fontSize)
          );
        }
      },

      setFont({ ID, VALUE }) {
        const text = findText(ID);
        if (text) {
          text.style.fontFamily = String(VALUE ?? "").trim() || DEFAULT_FONT;
        }
      },

      setRotation({ ID, VALUE }) {
        const text = findText(ID);
        const degrees = toNumber(VALUE, null);
        if (text && degrees !== null) text.rotation = (degrees * Math.PI) / 180;
      },

      setOpacity({ ID, VALUE }) {
        const text = findText(ID);
        const percent = toNumber(VALUE, null);
        if (text && percent !== null) {
          text.alpha = Math.min(100, Math.max(0, percent)) / 100;
        }
      },

      show({ ID }) {
        const text = findText(ID);
        if (text) text.visible = true;
      },

      hide({ ID }) {
        const text = findText(ID);
        if (text) text.visible = false;
      },

      delete({ ID }) {
        removeText(ID);
      },

      clearAll() {
        for (const text of printed.values()) {
          if (!text._destroyed) text.destroy();
        }
        printed.clear();
      },

      get({ PROPERTY, ID }) {
        const text = findText(ID);
        if (!text) return "";

        switch (PROPERTY) {
          case "content":
            return text.text;
          case "x":
            return text.x;
          case "y":
            return 0 - text.y;
          case "color":
            return formatColor(text.style.fill);
          case "size":
            return text.style.fontSize;
          case "font":
            return text.style.fontFamily;
          case "rotation":
            return (text.rotation * 180) / Math.PI;
          case "opacity":
            return text.alpha * 100;
          case "visible":
            return text.visible;
          default:
            return "";
        }
      },

      exists({ ID }) {
        return findText(ID) !== null;
      }
    }
  });

  function getLayer() {
    if (!layer || layer._destroyed) {
      layer = new Rarry.pixi.Container();
    }
    Rarry.getStage().addChild(layer);
    return layer;
  }

  function findText(ID) {
    const id = String(ID ?? "");
    const text = printed.get(id);
    if (!text || text._destroyed) {
      printed.delete(id);
      return null;
    }
    return text;
  }

  function removeText(ID) {
    const text = findText(ID);
    if (!text) return;
    text.destroy();
    printed.delete(String(ID ?? ""));
  }

  function toNumber(value, fallback) {
    if (value === "" || value === null || value === undefined) return fallback;
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  }

  function parseColor(value) {
    const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(
      String(value ?? "").trim()
    );
    if (!match) return null;

    let hex = match[1];
    if (hex.length === 3) hex = hex.replace(/./g, (c) => c + c);
    return parseInt(hex, 16);
  }

  function formatColor(value) {
    const number = typeof value === "number" ? value : 0;
    return "#" + number.toString(16).padStart(6, "0");
  }
})();
