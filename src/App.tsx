// Временный экран этапа 0: только название игры, без 3D
export function App() {
  return (
    <div
      style={{
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#000',
        color: '#fff',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '3rem',
        letterSpacing: '0.2em',
      }}
    >
      Spindle
    </div>
  );
}
