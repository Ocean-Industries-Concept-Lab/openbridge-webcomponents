// Storybook's dev server loads this file by its name and calls the default
// export with its router before it adds its own routes.
export {servePatchedSearch as default} from '../script/patch-storybook-search.mjs';
