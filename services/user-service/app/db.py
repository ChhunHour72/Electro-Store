from typing import Annotated

from fastapi import Depends
from sqlalchemy.orm import Session

from ecom_common.db import make_engine, make_session_dependency

engine = make_engine()
SessionDep = Annotated[Session, Depends(make_session_dependency(engine))]
