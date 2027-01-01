export function SkeletonBlock({ className = "", style, ...props }) {
  return <div className={`skeleton-block ${className}`.trim()} style={style} aria-hidden="true" {...props} />;
}

export function LoaderCardSkeleton({ featurePreviewCount = 3 }) {
  return (
    <div className="loader-card loader-card--skeleton" aria-hidden="true">
      <div className="loader-card-media">
        <SkeletonBlock className="skeleton-fill" />
      </div>
      <div className="loader-card-body">
        <h3>
          <span className="skeleton-block skeleton-loader-title-inline" aria-hidden="true" />
        </h3>
        <p className="loader-card-description">
          <span className="skeleton-block skeleton-loader-description-line" aria-hidden="true" />
          <span className="skeleton-block skeleton-loader-description-line skeleton-loader-description-line--short" aria-hidden="true" />
        </p>
        <div className="loader-card-spacer" />
        <div className="loader-card-info">
          <div className="loader-card-feature-label">
            <span className="skeleton-block skeleton-loader-icon-inline" aria-hidden="true" />
            <span className="skeleton-block skeleton-loader-feature-label-inline" aria-hidden="true" />
          </div>
          <div className="loader-card-feature-list">
            {Array.from({ length: featurePreviewCount }).map((_, index) => (
              <span className="skeleton-block skeleton-loader-feature-chip-inline" key={`feature-skeleton-${index}`} aria-hidden="true" />
            ))}
            <span className="skeleton-block skeleton-loader-feature-chip-inline skeleton-loader-feature-chip-inline--more" aria-hidden="true" />
          </div>
          <div className="loader-card-update">
            <span className="skeleton-block skeleton-loader-icon-inline" aria-hidden="true" />
            <span className="skeleton-block skeleton-loader-line" aria-hidden="true" />
          </div>
          <div className="loader-card-status">
            <span className="skeleton-block skeleton-loader-icon-inline" aria-hidden="true" />
            <span className="skeleton-block skeleton-loader-line" aria-hidden="true" />
          </div>
        </div>
        <div className="loader-card-action-row">
          <div className="checkout-pay-button loader-card-action loader-card-action--skeleton">
            <span className="skeleton-block skeleton-loader-action-inline" aria-hidden="true" />
          </div>
          <span className="loader-card-product-link loader-card-product-link--skeleton" aria-hidden="true">
            <span className="skeleton-block skeleton-loader-product-link-inline" aria-hidden="true" />
          </span>
        </div>
      </div>
    </div>
  );
}

/** A whole screen that is still being decided, such as an access check: picture, heading, fields and buttons. */
export function GateSkeleton({ label = "Loading", className = "" }) {
  return (
    <div className={`sk-gate ${className}`.trim()} role="status" aria-label={label}>
      <SkeletonBlock className="sk-gate-picture" />
      <SkeletonBlock style={{ width: "34%", height: 27 }} />
      <SkeletonBlock style={{ width: "60%", height: 21 }} />
      <SkeletonBlock className="sk-gate-field" />
      <div className="sk-gate-row">
        <SkeletonBlock />
        <SkeletonBlock />
      </div>
      <SkeletonBlock className="sk-gate-note" />
    </div>
  );
}

export function ReviewCardSkeleton({ index = 0 }) {
  return (
    <div className="review-card" aria-hidden="true">
      <div className="review-card-head">
        <div className="review-card-user">
          <SkeletonBlock className="review-card-avatar" />
          <div className="review-card-meta">
            <SkeletonBlock style={{ width: [96, 120, 80][index % 3], height: 14 }} />
            <SkeletonBlock style={{ width: 70, height: 11 }} />
          </div>
        </div>
        <SkeletonBlock style={{ width: 82, height: 14 }} />
      </div>
      <SkeletonBlock style={{ width: "100%", height: 13 }} />
      <SkeletonBlock style={{ width: ["72%", "54%", "86%"][index % 3], height: 13 }} />
    </div>
  );
}

export function ChangelogSkeleton() {
  return (
    <ol className="loader-changelog-list" role="status" aria-label="Loading changelog">
      {[3, 2, 2].map((lines, entry) => (
        <li className="loader-changelog-entry" key={entry}>
          <div className="loader-changelog-entry-head">
            <SkeletonBlock style={{ width: 64, height: 18 }} />
            <SkeletonBlock style={{ width: 92, height: 13 }} />
          </div>
          <ul className="loader-changelog-notes">
            {Array.from({ length: lines }, (_, index) => (
              <li key={index}>
                <SkeletonBlock style={{ width: ["78%", "56%", "68%"][(entry + index) % 3], height: 14 }} />
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}
