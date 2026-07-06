/** Minimal types for PlaceAutocompleteElement (new Places API widget). */

declare namespace google.maps {
  function importLibrary(
    name: "places",
  ): Promise<google.maps.PlacesLibrary>;
  function importLibrary(name: string): Promise<unknown>;

  interface PlacesLibrary {
    PlaceAutocompleteElement: typeof google.maps.places.PlaceAutocompleteElement;
  }
}

declare namespace google.maps.places {
  interface PlaceAutocompleteElementOptions {
    includedPrimaryTypes?: string[];
    includedRegionCodes?: string[];
    placeholder?: string;
    value?: string;
  }

  class PlaceAutocompleteElement extends HTMLElement {
    constructor(options?: PlaceAutocompleteElementOptions);
    includedPrimaryTypes?: string[];
    includedRegionCodes?: string[];
    placeholder?: string;
    value: string;
  }

  interface PlacePredictionSelectEvent extends Event {
    placePrediction: PlacePrediction;
  }

  interface PlacePrediction {
    toPlace(): Place;
  }

  interface AddressComponent {
    longText?: string | null;
    shortText?: string | null;
    types: string[];
  }

  class Place {
    addressComponents?: AddressComponent[];
    displayName?: string;
    fetchFields(options: { fields: string[] }): Promise<void>;
  }
}
