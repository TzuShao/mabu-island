function landscape() {
  let seed = 411,
    rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function forest(x, y, w, h, n, palette) {
    return Array.from({ length: n }, (_, i) => {
      let t = i / n,
        s = h * (0.38 + rand() * 0.66),
        c = palette[Math.floor(rand() * palette.length)];
      return `<g transform="translate(${x + t * w} ${y + rand() * 14}) scale(${s / 100})"><path fill="#785033" d="M-3 0v-42h6V0z"/><path fill="${c}" d="M0-112 19-66 11-68 27-36 17-39 34-10 0-4-34-10-17-39-27-36-11-68-19-66Z"/><path fill="#043d38" opacity=".27" d="M0-112 19-66 11-68 27-36 17-39 34-10 0-4Z"/></g>`;
    }).join("");
  }
  const pine = ["#175249", "#23715a", "#368055", "#549343"],
    far = ["#6ba790", "#559e87", "#498e7e"];
  document.querySelector(".art").innerHTML =
    `<svg viewBox="0 0 800 640" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs>
<linearGradient id="lake" x2="0" y2="1"><stop stop-color="#aff0d8"/><stop offset="1" stop-color="#3cb1ae"/></linearGradient>
<g id="cloud" fill="#ffffec"><path d="M0 32q5-14 30-13 19-35 42-9 26-6 34 12 21 0 25 10z"/><rect x="32" y="38" width="77" height="3" rx="2"/></g>
</defs>
<circle cx="553" cy="153" r="116" fill="#fffbc8" opacity=".33"/><circle cx="553" cy="153" r="91" fill="#fff2b2"/>
<g class="drift"><use href="#cloud" x="51" y="129"/><use href="#cloud" x="590" y="108"/><use href="#cloud" transform="translate(272 68) scale(.57)"/></g>
<g fill="none" stroke="#275d53" stroke-linecap="round" stroke-width="4"><path d="M396 115q12-4 20 7 5-13 19-15M451 86q9-3 14 6 4-10 14-11M372 139q6-1 11 5 4-9 11-9"/></g>
<path fill="#90c8b4" d="M0 277 116 191 193 223 295 144 367 211 441 182 552 257 688 161 800 244V420H0Z"/>
<path fill="#70b4a3" d="M295 144 273 202 206 287 367 211ZM688 161 654 242 617 265 800 305Z"/>
<path fill="#58a48a" d="M0 193 116 254 220 244 376 334 560 272 666 252 800 191V420H0Z"/>
${forest(0, 337, 810, 88, 95, far)}
<path fill="url(#lake)" d="M0 337H800V640H0Z"/>
${Array.from({ length: 90 }, () => `<rect x="${rand() * 790}" y="${340 + rand() * 280}" width="${10 + rand() * 58}" height="3" fill="#fff" opacity=".45" rx="2"/>`).join("")}
<ellipse cx="386" cy="486" rx="314" ry="83" fill="#0c8986" opacity=".34"/><ellipse cx="387" cy="473" rx="302" ry="79" fill="#fff9cf"/>
<path fill="#bb7843" d="M101 433 220 366 539 365 669 419 654 480 594 507 523 508 464 536 252 520 140 486Z"/>
<path fill="#f5b963" d="M145 435 240 456 263 520 176 498ZM273 470 378 477 393 530 305 523ZM562 455 661 425 640 480 586 502Z"/>
<path fill="#6d9e40" d="M94 431 161 368 245 348 417 315 569 350 679 422 636 466 477 503 348 501 210 481Z"/>
<path fill="#b8d558" d="M94 421 161 368 245 348 417 315 569 350 679 415 636 453 477 488 348 485 210 463Z"/>
${forest(152, 376, 444, 149, 28, pine)}
<path fill="#ffe299" d="M370 375Q565 405 400 433T496 484L409 498Q254 446 396 422T359 375Z"/>
<g transform="translate(301 224)">
<path fill="#e2a54e" d="M0 78 67 0 128 83V158H0Z"/><path fill="#995335" d="M128 83 205 70V142L128 158Z"/>
<path fill="#be4422" d="M67 0 154-9 225 72 128 87Z"/><path fill="#783b2a" d="M-17 85 66-11 144 88 126 93 66 18 0 91Z"/>
<path fill="#fff6c9" d="M-17 78 65-18 154-24 225 63 213 64 150-12 65-4-10 86Z"/>
<path fill="#5d422c" d="M49 158V99H82V158ZM111 34V-42H130V38Z"/><path fill="#ffea90" stroke="#773820" stroke-width="5" d="M13 99h24v27H13zM94 99h22v27H94zM148 95h34v26h-34Z"/>
<circle cx="66" cy="60" r="15" stroke="#fff5bc" stroke-width="5" fill="#23615b"/><path stroke="#734932" stroke-width="6" d="M-8 159H135M102-43H138"/>
</g>
<path stroke="#74472d" stroke-width="6" d="M531 363V180"/><path fill="#fe6832" d="M531 177 609 201 531 226Z"/><path fill="#fff9cf" d="M546 192 563 202 546 211Z"/>
${forest(128, 430, 134, 172, 7, pine)}${forest(520, 426, 128, 153, 7, pine)}
${forest(-36, 655, 208, 274, 14, ["#125346", "#126657"])}${forest(662, 659, 170, 256, 15, ["#125346", "#126657"])}
</svg>`;
}
landscape();
