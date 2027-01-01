export default function Loading({ id }) {
  return (
    <div id={id} class="editor-loading">
      <div class="spinner"></div>
      <p>Loading...</p>
    </div>
  );
}