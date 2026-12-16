// The moon in the sky and its gaze interaction share one world-space direction.
export const moonDirection = [-0.38, 0.44, -0.82];

// Inserted into the native sky dome, behind its sun and drifting clouds.
export const dreamSky = `
  if (y > -0.04) {
    float skyDay = clamp(dot(uHorizon, vec3(0.21, 0.72, 0.07)) * 1.3, 0.14, 1.0);
    float aboveSea = smoothstep(-0.04, 0.09, y);
    float afterglow = exp(-pow((y - 0.12) / 0.22, 2.0));
    float facing = dot(d.xz, normalize(uSunDir.xz + vec2(0.001)));
    vec3 sorbet = mix(vec3(0.77,0.36,0.63), vec3(1.04,0.52,0.29), 0.5 + 0.5*facing);
    col = mix(col, sorbet * skyDay, 0.68 * afterglow * aboveSea);
    col = mix(col, vec3(0.19,0.15,0.54) * skyDay, 0.53 * smoothstep(0.12,0.75,y));

    // Long, slowly shifting nacreous cloud bands catch a little pink and mint.
    float flow = 0.30 + 0.095*sin(d.x*3.2+d.z*2.1+t*0.018) + 0.035*sin(d.z*7.0-d.x*4.0);
    float veil = exp(-abs(y-flow)*29.0) * (0.56+0.44*sin(d.z*4.0+d.x*5.0));
    vec3 silk = mix(vec3(0.96,0.64,0.80),vec3(0.59,0.89,0.87),smoothstep(-0.6,0.7,d.x));
    col = mix(col, silk * (0.38+0.62*skyDay), 0.31 * veil);

    vec2 stars = d.xz / (1.0 + d.y) * 55.0;
    vec2 cell = floor(stars);
    float seed = fract(sin(dot(cell, vec2(17.13,71.73))) * 1347.54);
    vec2 offset = vec2(seed,fract(seed*21.751))*.56+.22;
    float dist = length(fract(stars)-offset);
    float aa = clamp(fwidth(stars.x)+fwidth(stars.y),0.018,0.19);
    float star = (1.0-smoothstep(0.035,0.035+aa,dist))*step(0.92,seed);
    col += vec3(0.9,0.8,0.7)*star*smoothstep(0.09,0.42,y)*(0.62+0.20*sin(2.0*t+38.0*seed));

    vec3 moon = normalize(vec3(${moonDirection.join(',')}));
    if (dot(d,moon) > 0.96) {
      vec3 east = normalize(cross(moon,vec3(0.0,1.0,0.0)));
      vec2 lunar = vec2(dot(d,east),dot(d,cross(east,moon))) / 0.046;
      float radius = length(lunar);
      float edge = clamp(fwidth(radius),0.014,0.18);
      float disc = 1.0-smoothstep(1.0-edge,1.0+edge,radius);
      float shadow = length(lunar-vec2(-0.28,0.17));
      float crescent = disc*smoothstep(0.97-edge,0.97+edge,shadow);
      col += vec3(1.0,0.63,0.42)*exp(-radius*radius*0.63)*0.18;
      col = mix(col, vec3(0.62,0.55,0.74)*max(0.35,skyDay), disc*0.32);
      col = mix(col, vec3(1.55,1.34,1.07), crescent);
    }
  }
`;

export const stormSky = `
  if (uTitanStorm > 0.003) {
    vec2 gust = d.xz / (max(y, 0.0) + 0.22) + vec2(t * 0.016, -t * 0.009);
    float shelf = smoothstep(-0.38, 0.42, fbm2(gust * 1.7) + 0.26 * fbm2(gust * 4.1));
    float horizonFire = exp(-pow((y - 0.055) / 0.13, 2.0));
    vec3 squall = mix(vec3(0.081, 0.095, 0.15), vec3(0.25, 0.20, 0.25), shelf);
    squall += vec3(0.68, 0.25, 0.095) * horizonFire * (0.50 + 0.50 * shelf);
    col = mix(col, squall, uTitanStorm * 0.83 * smoothstep(-0.24, -0.02, y));
  }
`;
