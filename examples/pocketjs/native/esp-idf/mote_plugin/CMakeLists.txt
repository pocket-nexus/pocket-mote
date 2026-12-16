set(mote "$ENV{POCKET_MOTE_ROOT}/runtime")
if(DEFINED POCKETJS_ROOT)
    set(adapter "${POCKETJS_ROOT}/platforms/mote")
elseif(DEFINED ENV{POCKETJS_ROOT})
    set(adapter "$ENV{POCKETJS_ROOT}/platforms/mote")
else()
    message(FATAL_ERROR "mote_plugin requires POCKETJS_ROOT")
endif()

idf_component_register(
    SRCS "src/mote_plugin.c"
         "${adapter}/bridge.c"
         "${mote}/scene.c"
         "${mote}/actors.c"
         "${mote}/raster.c"
         "${mote}/asset.c"
    INCLUDE_DIRS "include"
    PRIV_INCLUDE_DIRS "${mote}" "${adapter}/include"
    REQUIRES pocket_runtime
    PRIV_REQUIRES pocket_guest_quickjs esp_timer
)
target_compile_definitions(${COMPONENT_LIB} PRIVATE MOTE_LIBRARY MOTE_SIZE=256)
target_compile_options(${COMPONENT_LIB} PRIVATE -O3 -fno-math-errno -fno-trapping-math)
# Inline fminf/fmaxf in the hot raster and skinning loops on Xtensa while
# keeping strict IEEE checks in asset.c and the JS bridge.
set_source_files_properties(
    "${mote}/scene.c" "${mote}/actors.c" "${mote}/raster.c"
    PROPERTIES COMPILE_OPTIONS "-ffinite-math-only;-fno-signed-zeros"
)
