Source for the grey pictures in `assets/places`. Each file builds one place in 3D with Blender's Python module.

    pip install bpy numpy pillow
    mkdir -p out && python facetex.py             # the train's front, needed by subway.py
    python valley.py q=.8 spp=40 night=1          # add tall=1 (with q=.5) for phones
    python pack.py ../assets/places               # evens the tones and saves them

The skyline is different: `flight.js` builds that city live, and `node art/skyline.js` photographs its last frame.
Run it again after any change to `flight.js`, so the flight still lands exactly on the picture.
