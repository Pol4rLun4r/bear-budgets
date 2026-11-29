const normalizeBrandName = (name: string) =>
    name.normalize("NFKC").toLowerCase();

export default normalizeBrandName;
