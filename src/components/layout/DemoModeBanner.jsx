// Intentionally disabled.
//
// This component previously rendered a "demo mode" notice with sample login
// details. It has been removed from the public UI so that no demo/admin
// credentials or internal notices are ever shown to visitors. The file is kept
// as a harmless no-op to avoid breaking any lingering imports; it renders nothing.
export default function DemoModeBanner() {
  return null;
}
