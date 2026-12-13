import type { ImgHTMLAttributes } from "react";
import mediaSources from "../../assets/mediaSources";

function MediaImage({ src, onError, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const remote = typeof src === "string" ? mediaSources[src] : undefined;
  return (
    <img
      {...props}
      key={src}
      src={remote ?? src}
      decoding={props.decoding ?? "async"}
      referrerPolicy="no-referrer"
      onError={(event) => {
        if (remote && src && event.currentTarget.getAttribute("src") !== src) {
          event.currentTarget.src = src;
          return;
        }
        onError?.(event);
      }}
    />
  );
}
export default MediaImage;
