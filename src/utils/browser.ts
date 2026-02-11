type DirectoryPickerWindow = Window & {
  showDirectoryPicker?: () => Promise<unknown>;
};

export function supportsDirectoryPicker(): boolean {
  return typeof (window as DirectoryPickerWindow).showDirectoryPicker === "function";
}
