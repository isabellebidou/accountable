import SearchBox from "./SearchBox";
import UserMenu from "./UserMenu";

export default function TopBar() {
  return (
    <header className="top-bar">
      <SearchBox />
      <UserMenu />
    </header>
  );
}
