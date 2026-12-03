const image_extensions = [".png", ".svg", ".jpg", ".jpeg", ".gif", ".webp"];

function url_is_image(url) {
    const path = url.split("?")[0];
    for (const extension of image_extensions) {
        if (path.endsWith(extension)) {
            return true;
        }
    }
    return false;
}

export async function load(url, context, nextLoad) {
    if (url_is_image(url)) {
        return {
            format: "module",
            shortCircuit: true,
            source: 'export default "";',
        };
    }
    return nextLoad(url, context);
}
