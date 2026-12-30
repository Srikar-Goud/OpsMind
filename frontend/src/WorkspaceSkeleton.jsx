export function WorkspaceSkeleton({ page = location.pathname.split('/')[2] }) {
  return (
    <div
      role="status"
      aria-label="Loading workspace"
      className="workspaceBones"
    >
      <div className="boneNav" />
      <div>
        <div className="boneTop" />
        <div className="boneTitle" />
        <div className={'boneGrid ' + (page ? 'boneRows' : 'boneAtlas')}>
          {[1, 2, 3, 4].map((k) => (
            <i key={k} />
          ))}
        </div>
      </div>
    </div>
  );
}
