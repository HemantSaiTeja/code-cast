import React, { useEffect, useRef } from "react";
// Commonly used modes preloaded; others will be dynamically imported
import "codemirror/mode/javascript/javascript";
import "codemirror/theme/material.css";
import "codemirror/theme/dracula.css";
import "codemirror/theme/monokai.css";
import "codemirror/addon/edit/closetag";
import "codemirror/addon/edit/closebrackets";
import "codemirror/lib/codemirror.css";
import CodeMirror from "codemirror";
import { ACTIONS } from "../Actions";

// Map compiler language keys to CodeMirror mode names and optional mime
const LANGUAGE_TO_MODE = {
  javascript: { name: "javascript" },
  nodejs: { name: "javascript" },
  typescript: { name: "javascript" },
  python: { name: "python" },
  python3: { name: "python" },
  java: { name: "clike" },
  c: { name: "clike" },
  cpp: { name: "clike" },
  csharp: { name: "clike" },
  php: { name: "php" },
  ruby: { name: "ruby" },
  go: { name: "go" },
  rust: { name: "rust" },
  swift: { name: "swift" },
  scala: { name: "clike" },
  bash: { name: "shell" },
  sql: { name: "sql" },
  pascal: { name: "pascal" },
  r: { name: "r" },
};

// Dynamic imports for modes that aren't bundled by default
async function ensureModeLoaded(modeName) {
  try {
    switch (modeName) {
      case "python":
        await import("codemirror/mode/python/python");
        break;
      case "clike":
        await import("codemirror/mode/clike/clike");
        break;
      case "php":
        await import("codemirror/mode/php/php");
        break;
      case "ruby":
        await import("codemirror/mode/ruby/ruby");
        break;
      case "go":
        await import("codemirror/mode/go/go");
        break;
      case "rust":
        await import("codemirror/mode/rust/rust");
        break;
      case "swift":
        await import("codemirror/mode/swift/swift");
        break;
      case "shell":
        await import("codemirror/mode/shell/shell");
        break;
      case "sql":
        await import("codemirror/mode/sql/sql");
        break;
      case "pascal":
        await import("codemirror/mode/pascal/pascal");
        break;
      case "r":
        await import("codemirror/mode/r/r");
        break;
      case "javascript":
      default:
        // already imported at top
        break;
    }
  } catch (e) {
    // ignore load errors, fallback to JS mode
  }
}

function Editor({ socketRef, roomId, onCodeChange, selectedLanguage = "javascript", value = "" }) {
  const editorRef = useRef(null);
  
  useEffect(() => {
    const init = async () => {
      const editor = CodeMirror.fromTextArea(
        document.getElementById("realtimeEditor"),
        {
          mode: { name: "javascript", json: true },
          theme: "material",
          autoCloseTags: true,
          autoCloseBrackets: true,
          lineNumbers: true,
          lineWrapping: true,
          indentUnit: 2,
          tabSize: 2,
          indentWithTabs: false,
        }
      );
      
      // for sync the code
      editorRef.current = editor;

      // Set editor to fill container
      editor.setSize("100%", "100%");
      
      editorRef.current.on("change", (instance, changes) => {
        // console.log("changes", instance ,  changes );
        const { origin } = changes;
        const code = instance.getValue(); // code has value which we write
        onCodeChange(code);
        if (origin !== "setValue") {
          socketRef.current.emit(ACTIONS.CODE_CHANGE, {
            roomId,
            code,
          });
        }
      });
    };

    init();
  }, []);

  // Sync external value into editor when language changes or value updates
  useEffect(() => {
    if (!editorRef.current) return;
    const current = editorRef.current.getValue();
    if (current !== value) {
      const cursor = editorRef.current.getCursor();
      editorRef.current.setValue(value || "");
      editorRef.current.setCursor(cursor);
    }
  }, [value, selectedLanguage]);

  // Update CodeMirror mode when selectedLanguage changes
  useEffect(() => {
    if (!editorRef.current) return;
    const langKey = (selectedLanguage || "javascript").toLowerCase();
    const mapping = LANGUAGE_TO_MODE[langKey] || { name: "javascript" };
    ensureModeLoaded(mapping.name).then(() => {
      editorRef.current.setOption("mode", mapping);
    });
  }, [selectedLanguage]);

  // data receive from server
  useEffect(() => {
    if (socketRef.current) {
      socketRef.current.on(ACTIONS.CODE_CHANGE, ({ code }) => {
        if (typeof code === 'string') {
          const current = editorRef.current.getValue();
          if (current !== code) {
            editorRef.current.setValue(code);
          }
        }
      });
    }
    return () => {
      socketRef.current.off(ACTIONS.CODE_CHANGE);
    };
  }, [socketRef.current]);

  return (
    <div style={{ 
      height: "100%", 
      position: "relative",
      background: "#1e1e1e",
      overflow: "hidden"
    }}>
      <style>
        {`
          .CodeMirror {
            height: 100% !important;
            font-size: 15px !important;
            font-family: 'Fira Code', 'Source Code Pro', 'Monaco', 'Menlo', monospace !important;
            line-height: 1.6 !important;
          }
          .CodeMirror-line {
            padding-left: 20px;
          }
          .CodeMirror-gutters {
            background: #1e1e1e !important;
            border-right: 1px solid rgba(255, 255, 255, 0.1) !important;
            padding-right: 10px !important;
          }
          .CodeMirror-linenumber {
            color: rgba(255, 255, 255, 0.3) !important;
            font-size: 13px;
          }
          .CodeMirror-cursor {
            border-left: 2px solid var(--accent-color) !important;
          }
          .CodeMirror-selected {
            background: rgba(102, 126, 234, 0.2) !important;
          }
          .CodeMirror-focused .CodeMirror-selected {
            background: rgba(102, 126, 234, 0.3) !important;
          }
        `}
      </style>
      <textarea 
        id="realtimeEditor"
        style={{
          position: "absolute",
          width: "100%",
          height: "100%",
          border: "none",
          outline: "none",
        }}
      ></textarea>
    </div>
  );
}

export default Editor;