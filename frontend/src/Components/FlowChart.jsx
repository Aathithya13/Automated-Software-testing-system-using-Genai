import React, { useEffect, useRef } from "react";
import mermaid from "mermaid";

function FlowChart({ chart }) {

  const ref = useRef(null);

  useEffect(() => {

    if (!chart || !ref.current) return;

    mermaid.initialize({
      startOnLoad: false,
      theme: "dark"
    });

    try {

      /* CLEAN AI OUTPUT */

      let formatted = chart
        .replace(/graph TD/i, "graph TD\n")
        .replace(/-->/g, "-->\n")
        .replace(/\[/g, "[")
        .replace(/\]/g, "]")
        .replace(/"/g, "")        // remove quotes
        .replace(/\*/g, "x");     // avoid mermaid parsing issues

      mermaid.render("flowchartSvg", formatted)
        .then(({ svg }) => {
          ref.current.innerHTML = svg;
        });

    } catch (err) {
      console.error("Mermaid render error:", err);
    }

  }, [chart]);

  return (
    <div ref={ref} style={{ width: "100%", minHeight: "350px" }}></div>
  );
}

export default FlowChart;