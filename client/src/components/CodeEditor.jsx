import Editor from '@monaco-editor/react';

function CodeEditor({ value, onChange, readOnly = false, height = '100%' }) {
  return (
    <Editor
      height={height}
      language="javascript"
      theme="vs-dark"
      value={value}
      onChange={(v) => onChange(v ?? '')}
      options={{
        readOnly,
        automaticLayout: true,
        minimap: { enabled: false }
      }}
    />
  );
}

export default CodeEditor;
