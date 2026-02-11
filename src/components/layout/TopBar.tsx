export function TopBar(): JSX.Element {
  return (
    <header className="top-bar panel-surface panel-scanline">
      <div className="brand-block">
        <h1>ArkMusic</h1>
      </div>
      <div className="top-tabs" aria-label="功能入口">
        <button type="button" className="ghost-tab">
          播放历史
        </button>
        <button type="button" className="ghost-tab">
          自定义歌单
        </button>
      </div>
    </header>
  );
}
