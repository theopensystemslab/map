# How to: Theme component colours

Set these CSS custom properties on the component or any ancestor (e.g. `:root`) to theme it, e.g. for dark mode. Unset properties keep the defaults.

Labels, hints and errors use GOV.UK Frontend tokens (e.g. `--govuk-text-colour`), which also apply when set on the host page.

**`<address-autocomplete />`, `<geocode-autocomplete />`**

- `--autocomplete__input__color`
- `--autocomplete__input__background-color`
- `--autocomplete__input__border-color`
- `--autocomplete__hint__color`
- `--autocomplete__hint__background-color`
- `--autocomplete__dropdown-arrow-down__fill`
- `--autocomplete__menu__color`
- `--autocomplete__menu__background-color`
- `--autocomplete__menu__border-color`
- `--autocomplete__option__border-bottom`
- `--autocomplete__option__odd-background-color`
- `--autocomplete__option__hover-background-color`
- `--autocomplete__option__hover-border-color`
- `--autocomplete__option__no-results-color`
- `--autocomplete__option__no-results-background-color`

**`<postcode-search />`**

- `--postcode__input__color`
- `--postcode__input__background-color`

**`<my-map />`**

- `--map__border-color`
- `--map__focus-color`
- `--map__search__background-color`

Map controls and overlays aren't themeable, as they sit on the basemap. Use props such as `drawColor` and `featureColor` for features drawn on the map.
